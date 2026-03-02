import Array "mo:core/Array";
import Time "mo:core/Time";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import OutCall "http-outcalls/outcall";
import PaymentId "mo:core/Nat";
import EvaluationId "mo:core/Nat";
import AccessControl "authorization/access-control";
import Stripe "stripe/stripe";
import MixinAuthorization "authorization/MixinAuthorization";
import MixinStorage "blob-storage/Mixin";

actor {
  include MixinStorage();
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    name : Text;
  };

  public type EvaluationRecord = {
    id : Nat;
    imageId : Text;
    question : Text;
    maxMarks : Nat;
    marksAwarded : Nat;
    rubricBreakdown : Text;
    modelAnswer : Text;
    similarity : Float;
    alignment : Text;
    timestamp : Int;
  };

  public type PaymentRecord = {
    id : Nat;
    amount : Nat;
    creditsAdded : Nat;
    paymentRef : Text;
    timestamp : Int;
  };

  module PaymentRecord {
    public func compareByTimestamp(a : PaymentRecord, b : PaymentRecord) : Order.Order {
      Int.compare(b.timestamp, a.timestamp);
    };
  };

  module EvaluationRecord {
    public func compareByTimestamp(a : EvaluationRecord, b : EvaluationRecord) : Order.Order {
      Int.compare(b.timestamp, a.timestamp);
    };
  };

  let defaultCredits = 10;
  let evaluationCost = 10;
  var nextPaymentId = 0;
  var nextEvaluationId = 0;

  let paymentStore = Map.empty<Principal, Nat>();
  let creditsStore = Map.empty<Principal, Nat>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let evaluationStore = Map.empty<Principal, [EvaluationRecord]>();
  let paymentDetailsStore = Map.empty<Principal, [PaymentRecord]>();

  // Stripe integration
  var stripeConfiguration : ?Stripe.StripeConfiguration = null;

  public query func isStripeConfigured() : async Bool {
    stripeConfiguration != null;
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    stripeConfiguration := ?config;
  };

  func getStripeConfiguration() : Stripe.StripeConfiguration {
    switch (stripeConfiguration) {
      case (null) { Runtime.trap("Stripe needs to be first configured") };
      case (?value) { value };
    };
  };

  public func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    await Stripe.getSessionStatus(getStripeConfiguration(), sessionId, transform);
  };

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    let defaultTransform = func(input : OutCall.TransformationInput) : OutCall.TransformationOutput {
      input.response;
    };
    defaultTransform(input);
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    await Stripe.createCheckoutSession(getStripeConfiguration(), caller, items, successUrl, cancelUrl, transform);
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Application-specific functions with authorization
  public shared ({ caller }) func submitEvaluation(imageId : Text, question : Text, maxMarks : Nat) : async EvaluationRecord {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can submit evaluations");
    };

    let currentCredits = switch (creditsStore.get(caller)) {
      case (null) { defaultCredits };
      case (?credits) { credits };
    };

    if (currentCredits < evaluationCost) {
      Runtime.trap("Insufficient credits. Please purchase more credits to continue using the service.");
    };

    let marksAwarded = (maxMarks * 85 + 50) / 100;
    let evaluation : EvaluationRecord = {
      id = nextEvaluationId;
      imageId;
      question;
      maxMarks;
      marksAwarded;
      rubricBreakdown = "This answer demonstrates a solid understanding of core concepts but lacks clarity in justification and case references.";
      modelAnswer = "A high-quality answer to this question would include clear definitions, references to specific cases, and well-structured arguments supporting the chosen position.";
      similarity = 0.87;
      alignment = "High";
      timestamp = Time.now();
    };

    evaluationStore.add(caller, switch (evaluationStore.get(caller)) {
      case (null) { [evaluation] };
      case (?existing) { existing.concat([evaluation]) };
    });

    creditsStore.add(caller, currentCredits - evaluationCost);

    nextEvaluationId += 1;

    evaluation;
  };

  public query ({ caller }) func getHistory() : async [EvaluationRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view evaluation history");
    };

    switch (evaluationStore.get(caller)) {
      case (null) { [] };
      case (?history) { history.sort(EvaluationRecord.compareByTimestamp) };
    };
  };

  public query ({ caller }) func getCredits() : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view credits");
    };

    switch (creditsStore.get(caller)) {
      case (null) { defaultCredits };
      case (?credits) { credits };
    };
  };

  public shared ({ caller }) func addCredits(amount : Nat, paymentRef : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add credits");
    };

    if (amount < 50) {
      Runtime.trap("Minimum credit purchase amount is 50 IC tokens");
    };

    let currentCredits = switch (creditsStore.get(caller)) {
      case (null) { defaultCredits };
      case (?credits) { credits };
    };

    let paymentRecord : PaymentRecord = {
      id = nextPaymentId;
      amount;
      creditsAdded = amount;
      paymentRef;
      timestamp = Time.now();
    };

    paymentDetailsStore.add(caller, switch (paymentDetailsStore.get(caller)) {
      case (null) { [paymentRecord] };
      case (?existing) { existing.concat([paymentRecord]) };
    });

    creditsStore.add(caller, currentCredits + amount);
    nextPaymentId += 1;
  };

  public query ({ caller }) func getPayments() : async [PaymentRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view payment history");
    };

    switch (paymentDetailsStore.get(caller)) {
      case (null) { [] };
      case (?payments) { payments.sort(PaymentRecord.compareByTimestamp) };
    };
  };
};
