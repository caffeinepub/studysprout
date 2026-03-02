import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Coins, FileText } from "lucide-react";
import { useState } from "react";
import type { EvaluationRecord } from "../backend.d";
import {
  useGetCallerUserProfile,
  useGetCredits,
  useGetHistory,
} from "../hooks/useQueries";

function formatDate(timestamp: bigint): string {
  // timestamp is in nanoseconds
  const ms = Number(timestamp / 1_000_000n);
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function AlignmentBadge({ alignment }: { alignment: string }) {
  const lower = alignment.toLowerCase();
  if (lower.includes("high")) {
    return (
      <Badge className="text-xs font-medium bg-success text-success-foreground hover:bg-success">
        High
      </Badge>
    );
  }
  if (lower.includes("medium") || lower.includes("moderate")) {
    return (
      <Badge variant="secondary" className="text-xs font-medium">
        Medium
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="text-xs font-medium text-muted-foreground"
    >
      Low
    </Badge>
  );
}

function EvaluationDetailRow({ record }: { record: EvaluationRecord }) {
  return (
    <TableRow className="bg-muted/40">
      <TableCell colSpan={5} className="p-4">
        <div className="space-y-4 max-w-3xl">
          {/* Full question */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Question
            </p>
            <p className="text-sm text-foreground">{record.question}</p>
          </div>

          {/* Marks & Similarity */}
          <div className="flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Marks Awarded
              </p>
              <p className="text-sm font-semibold text-foreground">
                {record.marksAwarded.toString()} / {record.maxMarks.toString()}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Similarity Score
              </p>
              <p className="text-sm font-semibold text-foreground">
                {(record.similarity * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Alignment
              </p>
              <AlignmentBadge alignment={record.alignment} />
            </div>
          </div>

          {/* Rubric Breakdown */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Rubric Breakdown
            </p>
            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {record.rubricBreakdown}
            </p>
          </div>

          {/* Model Answer */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Model Answer
            </p>
            <div className="bg-background border border-border rounded p-3">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {record.modelAnswer}
              </p>
            </div>
          </div>
        </div>
      </TableCell>
    </TableRow>
  );
}

function HistoryTableSkeleton() {
  return (
    <div className="space-y-2">
      {["sk-1", "sk-2", "sk-3"].map((k) => (
        <Skeleton key={k} className="h-12 w-full rounded" />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { data: userProfile } = useGetCallerUserProfile();
  const { data: credits, isLoading: creditsLoading } = useGetCredits();
  const { data: history, isLoading: historyLoading } = useGetHistory();

  const [expandedId, setExpandedId] = useState<bigint | null>(null);

  const sorted = history
    ? [...history].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
    : [];

  const toggleRow = (id: bigint) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-foreground tracking-tight">
            {userProfile?.name ? `Hello, ${userProfile.name}` : "Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your evaluations and account overview
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 border border-border rounded bg-card">
            <Coins className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Credits</span>
            {creditsLoading ? (
              <Skeleton className="h-4 w-6 inline-block" />
            ) : (
              <span className="text-sm font-semibold text-foreground">
                {credits?.toString() ?? "0"}
              </span>
            )}
          </div>
          <Button asChild size="sm" className="text-sm">
            <Link to="/evaluate">New Evaluation</Link>
          </Button>
        </div>
      </div>

      {/* Credits warning */}
      {!creditsLoading && credits !== undefined && Number(credits) < 10 && (
        <div className="flex items-center justify-between px-4 py-3 bg-warning/10 border border-warning/30 rounded text-sm">
          <span className="text-foreground">
            You have fewer than 10 credits. Purchase more to continue
            evaluating.
          </span>
          <Button asChild variant="outline" size="sm" className="ml-4 shrink-0">
            <Link to="/buy-credits">Buy Credits</Link>
          </Button>
        </div>
      )}

      {/* History section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Evaluation History
          </h2>
          <span className="text-xs text-muted-foreground">
            {sorted.length} {sorted.length === 1 ? "evaluation" : "evaluations"}
          </span>
        </div>

        {historyLoading ? (
          <HistoryTableSkeleton />
        ) : sorted.length === 0 ? (
          <div className="border border-border rounded py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No evaluations yet.</p>
            <Button asChild variant="link" size="sm" className="mt-2 text-sm">
              <Link to="/evaluate">Submit your first answer →</Link>
            </Button>
          </div>
        ) : (
          <div className="border border-border rounded overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="text-xs font-semibold text-muted-foreground w-[40%]">
                    Question
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground text-center">
                    Marks
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground text-center hidden sm:table-cell">
                    Alignment
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground text-right hidden sm:table-cell">
                    Date
                  </TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((record) => (
                  <>
                    <TableRow
                      key={record.id.toString()}
                      onClick={() => toggleRow(record.id)}
                      className="cursor-pointer hover:bg-muted/30"
                    >
                      <TableCell className="text-sm text-foreground py-3">
                        <span className="line-clamp-1">{record.question}</span>
                      </TableCell>
                      <TableCell className="text-sm text-center font-medium text-foreground py-3">
                        {record.marksAwarded.toString()}/
                        {record.maxMarks.toString()}
                      </TableCell>
                      <TableCell className="text-center py-3 hidden sm:table-cell">
                        <AlignmentBadge alignment={record.alignment} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground text-right py-3 hidden sm:table-cell">
                        {formatDate(record.timestamp)}
                      </TableCell>
                      <TableCell className="py-3 pr-3">
                        {expandedId === record.id ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                    </TableRow>
                    {expandedId === record.id && (
                      <EvaluationDetailRow
                        key={`detail-${record.id.toString()}`}
                        record={record}
                      />
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
        <Button asChild variant="outline" size="sm" className="text-sm">
          <Link to="/evaluate">Submit New Answer</Link>
        </Button>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-sm text-muted-foreground"
        >
          <Link to="/buy-credits">Purchase Credits</Link>
        </Button>
      </div>
    </div>
  );
}
