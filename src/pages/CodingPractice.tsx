import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { codingChallenges, getTopics, filterChallenges, type CodingChallenge } from "@/lib/coding-challenges";
import { evaluateCodingSubmission, type CodingEvaluationResult } from "@/lib/coding-evaluator";
import { useAuth } from "@/lib/auth-context";
import { syncAssessmentResult } from "@/lib/assessment-sync";
import { cn } from "@/lib/utils";
import { Code2, Play, Eye, EyeOff, CheckCircle2, XCircle, Filter, Trophy, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function CodingPractice() {
  const { user } = useAuth();
  const userId = user?.id || "guest";
  const storageKey = `skillintel_verified_coding_${userId}`;

  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [diffFilter, setDiffFilter] = useState<string>("all");
  const [selectedChallenge, setSelectedChallenge] = useState<CodingChallenge | null>(null);
  const [code, setCode] = useState("");
  const [showSolution, setShowSolution] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<CodingEvaluationResult | null>(null);
  const [solved, setSolved] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setSolved(saved ? new Set(JSON.parse(saved) as string[]) : new Set());
    } catch {
      setSolved(new Set());
    }
  }, [storageKey]);

  const topics = getTopics();
  const filtered = filterChallenges(
    topicFilter === "all" ? undefined : topicFilter,
    diffFilter === "all" ? undefined : (diffFilter as "Easy" | "Medium" | "Hard")
  );

  const openChallenge = (c: CodingChallenge) => {
    setSelectedChallenge(c);
    setCode(c.starterCode);
    setShowSolution(false);
    setEvalResult(null);
  };

  const handleRunTests = async () => {
    if (!selectedChallenge) return;
    setEvaluating(true);
    try {
      const res = await evaluateCodingSubmission(selectedChallenge, code);
      setEvalResult(res);

      if (res.passedAll) {
        const nextSolved = new Set(solved);
        const alreadySolved = nextSolved.has(selectedChallenge.id);
        nextSolved.add(selectedChallenge.id);
        setSolved(nextSolved);

        try {
          localStorage.setItem(storageKey, JSON.stringify(Array.from(nextSolved)));
        } catch {
          // ignore storage quota errors
        }

        // Verified coding readiness score reflects verified solved challenge ratio (with meaningful weight)
        const verifiedCodingScore = Math.min(
          100,
          Math.max(60, Math.round((nextSolved.size / Math.max(1, codingChallenges.length)) * 100) + 40)
        );

        if (user && !alreadySolved) {
          await syncAssessmentResult({
            userId: user.id,
            role: user.role,
            careerStage: user.careerStage,
            email: user.email,
            name: user.name,
            domain: "coding",
            score: verifiedCodingScore,
            attemptId: `coding-${selectedChallenge.id}-${Date.now()}`,
            breakdown: {
              challengeId: selectedChallenge.id,
              solvedCount: nextSolved.size,
              totalChallenges: codingChallenges.length,
            },
          });
        }
        toast.success(`All ${res.totalCount} test cases passed! Verified solution recorded.`);
      } else {
        toast.error(res.error || `${res.passedCount}/${res.totalCount} test cases passed.`);
      }
    } finally {
      setEvaluating(false);
    }
  };

  const diffColor = (d: string) =>
    d === "Easy"
      ? "bg-green-500/10 text-green-700 border-green-500/20"
      : d === "Medium"
      ? "bg-yellow-500/10 text-yellow-700 border-yellow-500/20"
      : "bg-red-500/10 text-red-700 border-red-500/20";

  if (selectedChallenge) {
    return (
      <DashboardLayout>
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setSelectedChallenge(null)}>
                ← Back
              </Button>
              <h1 className="font-display text-xl font-bold">{selectedChallenge.title}</h1>
              <Badge className={cn("text-xs", diffColor(selectedChallenge.difficulty))}>
                {selectedChallenge.difficulty}
              </Badge>
              <Badge variant="outline" className="text-xs">{selectedChallenge.topic}</Badge>
            </div>
            {solved.has(selectedChallenge.id) && (
              <Badge className="bg-green-500/10 text-green-700">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Verified Solved
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Problem Description */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Problem Description</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                  {selectedChallenge.description.split("\n").map((line, i) => (
                    <p key={i} className={line.startsWith("**") ? "font-semibold" : ""}>
                      {line.replace(/\*\*/g, "")}
                    </p>
                  ))}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Test Cases:</p>
                  {selectedChallenge.testCases.map((tc, i) => (
                    <code key={i} className="block text-xs bg-muted p-1.5 rounded font-mono">{tc}</code>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Code Editor + Sandbox Test Runner */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">Your Code (Isolated Sandbox Evaluation)</CardTitle>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleRunTests} disabled={evaluating}>
                        {evaluating ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5 mr-1" />
                        )}
                        Run & Verify Tests
                      </Button>
                      <Button
                        size="sm"
                        variant={showSolution ? "default" : "outline"}
                        onClick={() => setShowSolution(!showSolution)}
                      >
                        {showSolution ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Eye className="h-3.5 w-3.5 mr-1" />}
                        {showSolution ? "Hide" : "Show"} Solution
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="font-mono text-sm min-h-[200px] bg-muted/50"
                    placeholder="Write your solution here..."
                  />

                  {evalResult && (
                    <div
                      className={cn(
                        "p-3 rounded-lg border text-xs space-y-2",
                        evalResult.passedAll
                          ? "border-green-500/30 bg-green-500/5"
                          : "border-destructive/30 bg-destructive/5"
                      )}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>
                          Test Result: {evalResult.passedCount}/{evalResult.totalCount} Passed
                        </span>
                        <Badge variant={evalResult.passedAll ? "default" : "destructive"} className="text-[10px]">
                          {evalResult.scorePercent}%
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        {evalResult.results.map((r, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            {r.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />
                            )}
                            <div>
                              <p className="font-mono font-medium">{r.label}</p>
                              <p className="text-muted-foreground">{r.details}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {showSolution && (
                <Card className="border-primary/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-primary">Reference Solution</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto font-mono">
                      {selectedChallenge.solution}
                    </pre>
                    <div className="p-3 bg-primary/5 rounded-lg">
                      <p className="text-xs font-medium text-primary mb-1">Explanation:</p>
                      <p className="text-xs text-muted-foreground">{selectedChallenge.explanation}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Code2 className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-display text-2xl font-bold">Coding Practice</h1>
            <p className="text-muted-foreground text-sm">
              Implement and pass sandboxed test cases to earn verified coding readiness
            </p>
          </div>
          <Badge variant="secondary" className="ml-auto">
            <Trophy className="h-3 w-3 mr-1" /> {solved.size}/{codingChallenges.length} Verified Solved
          </Badge>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <Select value={topicFilter} onValueChange={setTopicFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-3.5 w-3.5 mr-2" />
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Topics</SelectItem>
              {topics.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={diffFilter} onValueChange={setDiffFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="Easy">Easy</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Challenge Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <Card
              key={c.id}
              className={cn(
                "cursor-pointer hover:shadow-md transition-all hover:border-primary/30",
                solved.has(c.id) && "border-green-500/30 bg-green-500/5"
              )}
              onClick={() => openChallenge(c)}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-sm">{c.title}</h3>
                  {solved.has(c.id) && <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />}
                </div>
                <div className="flex gap-2">
                  <Badge className={cn("text-xs", diffColor(c.difficulty))}>{c.difficulty}</Badge>
                  <Badge variant="outline" className="text-xs">{c.topic}</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {c.description.split("\n")[0].replace(/\*\*/g, "").replace(/`/g, "")}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Code2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No challenges match your filters.</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
