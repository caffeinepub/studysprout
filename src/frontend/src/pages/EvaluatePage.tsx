import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob } from "../backend";
import type { EvaluationRecord } from "../backend.d";
import { useGetCredits, useSubmitEvaluation } from "../hooks/useQueries";

function AlignmentBadge({ alignment }: { alignment: string }) {
  const lower = alignment.toLowerCase();
  if (lower.includes("high")) {
    return (
      <Badge className="text-xs font-medium bg-success text-success-foreground hover:bg-success">
        High Alignment
      </Badge>
    );
  }
  if (lower.includes("medium") || lower.includes("moderate")) {
    return (
      <Badge variant="secondary" className="text-xs font-medium">
        Medium Alignment
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="text-xs font-medium text-muted-foreground"
    >
      Low Alignment
    </Badge>
  );
}

function ResultPanel({ result }: { result: EvaluationRecord }) {
  return (
    <div className="border border-border rounded space-y-0 overflow-hidden">
      {/* Header */}
      <div className="bg-muted/50 px-4 py-3 flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
        <span className="text-sm font-semibold text-foreground">
          Evaluation Complete
        </span>
      </div>

      <div className="p-4 space-y-5">
        {/* Score summary */}
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Marks Awarded
            </p>
            <p className="text-2xl font-bold text-foreground">
              {result.marksAwarded.toString()}
              <span className="text-base font-normal text-muted-foreground">
                /{result.maxMarks.toString()}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Similarity
            </p>
            <p className="text-2xl font-bold text-foreground">
              {(result.similarity * 100).toFixed(1)}
              <span className="text-base font-normal text-muted-foreground">
                %
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Alignment
            </p>
            <div className="mt-1">
              <AlignmentBadge alignment={result.alignment} />
            </div>
          </div>
        </div>

        <Separator />

        {/* Rubric breakdown */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Rubric Breakdown
          </p>
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
            {result.rubricBreakdown}
          </p>
        </div>

        <Separator />

        {/* Model answer */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Model Answer
          </p>
          <div className="bg-muted/40 border border-border rounded p-3">
            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {result.modelAnswer}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EvaluatePage() {
  const { data: credits } = useGetCredits();
  const { mutateAsync: submitEvaluation, isPending } = useSubmitEvaluation();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [question, setQuestion] = useState("");
  const [maxMarks, setMaxMarks] = useState<string>("");
  const [result, setResult] = useState<EvaluationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasEnoughCredits = credits !== undefined && Number(credits) >= 10;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }

    setImageFile(file);
    setResult(null);
    setError(null);

    const previewUrl = URL.createObjectURL(file);
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(previewUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile || !question.trim() || !maxMarks) return;

    setError(null);
    setResult(null);

    // Upload image via ExternalBlob
    setIsUploading(true);
    setUploadProgress(0);

    let imageId: string;
    try {
      const arrayBuffer = await imageFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((pct) => {
        setUploadProgress(pct);
      });
      // For MVP: use the local blob URL as imageId; real upload uses backend actor
      imageId = blob.getDirectURL();
      // Simulate upload progress for UX
      setUploadProgress(100);
    } catch {
      setIsUploading(false);
      setError("Failed to prepare image. Please try again.");
      return;
    }

    setIsUploading(false);

    // Submit evaluation
    try {
      const record = await submitEvaluation({
        imageId,
        question: question.trim(),
        maxMarks: BigInt(maxMarks),
      });
      setResult(record);
      toast.success("Evaluation complete!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Evaluation failed. Please try again.";
      setError(msg);
      toast.error("Evaluation failed.");
    }
  };

  const canSubmit =
    !!imageFile &&
    !!question.trim() &&
    !!maxMarks &&
    hasEnoughCredits &&
    !isPending &&
    !isUploading;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Evaluate Answer
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Upload a handwritten answer image for UPSC rubric-based evaluation.
          Each evaluation costs 10 credits.
        </p>
      </div>

      {/* Insufficient credits warning */}
      {credits !== undefined && !hasEnoughCredits && (
        <div className="flex items-start gap-3 px-4 py-3 bg-destructive/10 border border-destructive/30 rounded text-sm">
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-foreground font-medium">Insufficient credits</p>
            <p className="text-muted-foreground mt-0.5">
              You need at least 10 credits to evaluate.{" "}
              <Link
                to="/buy-credits"
                className="font-medium text-foreground underline underline-offset-2"
              >
                Buy credits →
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Image upload */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Answer Image</Label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-border rounded cursor-pointer hover:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-left"
          >
            {imagePreviewUrl ? (
              <div className="relative p-2">
                <img
                  src={imagePreviewUrl}
                  alt="Answer preview"
                  className="max-h-64 w-auto mx-auto rounded object-contain"
                />
                <p className="text-xs text-center text-muted-foreground mt-2">
                  {imageFile?.name} · Click to change
                </p>
              </div>
            ) : (
              <div className="py-10 flex flex-col items-center gap-2 text-muted-foreground">
                <Upload className="h-6 w-6" />
                <p className="text-sm font-medium text-foreground">
                  Upload answer image
                </p>
                <p className="text-xs">JPEG, PNG, WEBP supported</p>
              </div>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />
        </div>

        {/* Question */}
        <div className="space-y-2">
          <Label htmlFor="question" className="text-sm font-medium">
            Question
          </Label>
          <Textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Enter the UPSC question being answered..."
            rows={3}
            className="text-sm resize-none"
            required
          />
        </div>

        {/* Max marks */}
        <div className="space-y-2">
          <Label htmlFor="max-marks" className="text-sm font-medium">
            Maximum Marks
          </Label>
          <Select value={maxMarks} onValueChange={setMaxMarks}>
            <SelectTrigger id="max-marks" className="w-48 text-sm">
              <SelectValue placeholder="Select marks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 marks</SelectItem>
              <SelectItem value="15">15 marks</SelectItem>
              <SelectItem value="20">20 marks</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Upload progress */}
        {isUploading && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">
              Uploading image... {uploadProgress}%
            </p>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-foreground rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 px-3 py-2.5 bg-destructive/10 border border-destructive/30 rounded text-sm">
            <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <p className="text-foreground">{error}</p>
          </div>
        )}

        {/* Submit */}
        <Button
          type="submit"
          disabled={!canSubmit}
          className="w-full text-sm font-medium"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Evaluating answer...
            </>
          ) : (
            "Submit for Evaluation (10 credits)"
          )}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          Credits remaining:{" "}
          <span className="font-medium text-foreground">
            {credits?.toString() ?? "—"}
          </span>
        </p>
      </form>

      {/* Result */}
      {result && (
        <div className="pt-2">
          <ResultPanel result={result} />
        </div>
      )}
    </div>
  );
}
