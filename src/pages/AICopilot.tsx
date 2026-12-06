import { useState, useRef, useEffect, lazy, Suspense } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDataset } from "@/hooks/use-dataset";
import { useAuth } from "@/lib/auth-context";
import {
  generateResponse,
  generateStageAwareResponse,
  generateProgressiveCopilotResponse,
  type CopilotEngineMode,
  CopilotMessage,
} from "@/lib/copilot-engine";
import {
  loadCareerProfile,
  type CareerProfileRecord,
} from "@/lib/profile/career-profile-service";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, Send, User, Sparkles, Brain, Target, BookOpen, FileText, TrendingUp, Search, Mic, Code2 } from "lucide-react";

const LazyMarkdown = lazy(() => import("react-markdown"));

const studentQuickPrompts = [
  { label: "Academic & GPA tips", prompt: "How can I improve my GPA and academic score?", icon: BookOpen },
  { label: "Data Science alignment", prompt: "How do I become a Data Scientist?", icon: Target },
  { label: "Skill gaps", prompt: "What skills am I missing?", icon: Brain },
  { label: "Find jobs", prompt: "Find jobs for me", icon: Search },
  { label: "Learning path", prompt: "Make me a personalized learning path", icon: BookOpen },
  { label: "Readiness check", prompt: "Am I ready for placement?", icon: TrendingUp },
  { label: "Interview prep", prompt: "Help me prepare for interviews", icon: Mic },
  { label: "Coding practice", prompt: "Suggest coding challenges for me", icon: Code2 },
  { label: "Resume tips", prompt: "Give me resume improvement tips", icon: FileText },
  { label: "Learn Python", prompt: "Where can I learn Python?", icon: Sparkles },
];

const staffQuickPrompts = [
  { label: "Verified Roster", prompt: "Show verified student roster", icon: User },
  { label: "Cohort Analytics", prompt: "Show faculty cohort analytics", icon: TrendingUp },
  { label: "Drive Eligibility", prompt: "Check placement drive eligibility criteria", icon: Target },
  { label: "Data Science alignment", prompt: "How do I become a Data Scientist?", icon: Brain },
  { label: "Interview prep", prompt: "Help me prepare for interviews", icon: Mic },
  { label: "Resume tips", prompt: "Give me resume improvement tips", icon: FileText },
];

const fresherQuickPrompts = [
  { label: "Readiness check", prompt: "What is my readiness score?", icon: TrendingUp },
  { label: "Entry-level jobs", prompt: "Find jobs for me", icon: Search },
  { label: "Skill gaps", prompt: "What skills am I missing?", icon: Brain },
  { label: "Resume tips", prompt: "Give me resume improvement tips", icon: FileText },
  { label: "Interview prep", prompt: "Help me prepare for interviews", icon: Mic },
  { label: "Data Analyst track", prompt: "How do I become a Data Analyst?", icon: Target },
];

const professionalQuickPrompts = [
  { label: "Growth readiness", prompt: "What is my readiness score?", icon: TrendingUp },
  { label: "Job-switch roles", prompt: "Find jobs for me", icon: Search },
  { label: "Upskilling gaps", prompt: "What skills am I missing?", icon: Brain },
  { label: "ATS & Resume tips", prompt: "Give me resume improvement tips", icon: FileText },
  { label: "Senior interview prep", prompt: "Help me prepare for interviews", icon: Mic },
  { label: "ML Engineer transition", prompt: "How do I become a Machine Learning Engineer?", icon: Target },
];

export default function AICopilot() {
  const { user } = useAuth();
  const { data, isLoading } = useDataset();
  const isJobSeeker = user?.role === "job_seeker";
  const careerStage = user?.careerStage === "professional" ? "professional" : "fresher";

  const [careerProfile, setCareerProfile] = useState<CareerProfileRecord | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [engineMode, setEngineMode] = useState<CopilotEngineMode>("verified_deterministic");
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isJobSeeker && user) {
      loadCareerProfile(user.id, careerStage, user.email, user.name).then(setCareerProfile);
    }
  }, [isJobSeeker, user, careerStage]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  if (isJobSeeker) {
    if (!careerProfile) {
      return (
        <DashboardLayout>
          <div className="space-y-6">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-[600px]" />
          </div>
        </DashboardLayout>
      );
    }

    const activePrompts =
      careerStage === "professional" ? professionalQuickPrompts : fresherQuickPrompts;

    const handleStageSend = async (text?: string) => {
      const msg = (text || input).trim();
      if (!msg) return;
      const userMsg: CopilotMessage = {
        id: `msg-${Date.now()}`,
        role: "user",
        content: msg,
        timestamp: new Date(),
      };
      const nextHistory = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);

      const fallback = generateStageAwareResponse(msg, careerProfile);
      const allowCloudInvoke = Boolean(
        user && !user.id.startsWith("demo-") && !user.id.startsWith("offline-")
      );
      const result = await generateProgressiveCopilotResponse({
        message: msg,
        role: user?.role || "job_seeker",
        careerStage,
        contextSummary: `Candidate: ${careerProfile.fullName}, Stage: ${careerStage}, Skills: ${careerProfile.technicalSkills.join(", ") || "None"}, Experience: ${careerProfile.totalExperienceYears} yrs, ATS: ${careerProfile.atsScore ?? "Pending"}`,
        history: nextHistory,
        fallbackContent: fallback,
        allowCloudInvoke,
      });

      setEngineMode(result.mode);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-resp`,
          role: "assistant",
          content: result.content,
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    };

    return (
      <DashboardLayout>
        <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">SkillIntel AI Career Assistant</h1>
              <p className="text-muted-foreground text-sm">
                {careerStage === "professional"
                  ? `Career Growth & Transition Strategist • ${careerProfile.fullName}`
                  : `First-Job & Fresher Career Coach • ${careerProfile.fullName}`}
              </p>
            </div>
            <Badge variant="secondary" className="ml-auto">
              <Sparkles className="h-3 w-3 mr-1" />{" "}
              {careerStage === "professional" ? "Professional Stage" : "Fresher Stage"} •{" "}
              {engineMode === "live_llm" ? "Live LLM" : "Verified Engine"}
            </Badge>
          </div>

          <Card className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                    <Bot className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="font-display text-xl font-semibold mb-2">Welcome, {careerProfile.fullName}!</h2>
                  <p className="text-muted-foreground text-center max-w-md mb-6 text-sm">
                    {careerStage === "professional"
                      ? "I analyze your work experience, achievements, and target roles to guide job transitions and upskilling."
                      : "I analyze your graduation profile, projects, and skills to guide your entry-level job search and interview prep."}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-lg">
                    {activePrompts.map((qp) => (
                      <Button
                        key={qp.label}
                        variant="outline"
                        size="sm"
                        className="justify-start gap-2 h-auto py-2 text-xs"
                        onClick={() => handleStageSend(qp.prompt)}
                      >
                        <qp.icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                        {qp.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted/70 text-foreground"
                        }`}
                      >
                        {msg.role === "assistant" ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <Suspense fallback={<p className="whitespace-pre-wrap text-sm">{msg.content}</p>}>
                              <LazyMarkdown>{msg.content}</LazyMarkdown>
                            </Suspense>
                          </div>
                        ) : (
                          msg.content
                        )}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="text-xs text-muted-foreground italic px-2">Analyzing your career profile...</div>
                  )}
                </div>
              )}
            </ScrollArea>
            <div className="p-3 border-t flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleStageSend();
                  }
                }}
                placeholder="Ask about readiness, missing skills, resume tips, or matched jobs..."
              />
              <Button onClick={() => handleStageSend()} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (isLoading || !data) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-[600px]" />
        </div>
      </DashboardLayout>
    );
  }

  const student = data.students[0];

  if (!student) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-3">
          <Bot className="h-10 w-10 text-primary" />
          <h2 className="font-display text-xl font-semibold">No student profile available</h2>
          <p className="text-muted-foreground text-sm max-w-md">
            AI Copilot needs a student profile to analyze. Sign in as a student or add student data to get started.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const handleSend = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg) return;

    const userMsg: CopilotMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: msg,
      timestamp: new Date(),
    };
    const nextHistory = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const fallback = generateResponse(msg, student, data.skills, user?.role);
    const allowCloudInvoke = Boolean(
      user && !user.id.startsWith("demo-") && !user.id.startsWith("offline-")
    );
    const result = await generateProgressiveCopilotResponse({
      message: msg,
      role: user?.role || "student",
      careerStage: user?.careerStage ?? "student",
      contextSummary: `Student: ${student.name}, Dept: ${student.department}, GPA: ${student.gpa || "Pending"}, Attendance: ${student.attendance || "Pending"}%, Skills: ${student.skills.map((s) => s.name).join(", ") || "None"}`,
      history: nextHistory,
      fallbackContent: fallback,
      allowCloudInvoke,
    });

    setEngineMode(result.mode);
    const assistantMsg: CopilotMessage = {
      id: `msg-${Date.now()}-resp`,
      role: "assistant",
      content: result.content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setIsTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeInstitutionalPrompts =
    user?.role === "faculty" || user?.role === "placement" || user?.role === "admin"
      ? staffQuickPrompts
      : studentQuickPrompts;

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">SkillIntel AI Copilot</h1>
            <p className="text-muted-foreground text-sm">
              Your personalized career & academic advisor • Analyzing {student.name}'s profile
            </p>
          </div>
          <Badge variant="secondary" className="ml-auto">
            <Sparkles className="h-3 w-3 mr-1" />{" "}
            {engineMode === "live_llm" ? "Live LLM Connected" : "Verified AI Engine"}
          </Badge>
        </div>

        {/* Chat Area */}
        <Card className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                  <Bot className="h-8 w-8 text-primary" />
                </div>
                <h2 className="font-display text-xl font-semibold mb-2">Welcome, {user?.name}!</h2>
                <p className="text-muted-foreground text-center max-w-md mb-6">
                  I'm your AI Copilot. I analyze your academic data, skills, and career goals to give personalized recommendations.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-lg">
                  {activeInstitutionalPrompts.map((qp) => (
                    <Button
                      key={qp.label}
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 h-auto py-2 text-xs"
                      onClick={() => handleSend(qp.prompt)}
                    >
                      <qp.icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {qp.label}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0 mt-1">
                        <Bot className="h-4 w-4 text-primary" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&_a]:text-primary [&_a]:underline [&_table]:text-xs">
                          <Suspense fallback={<p className="whitespace-pre-wrap text-sm">{msg.content}</p>}>
                            <LazyMarkdown>{msg.content}</LazyMarkdown>
                          </Suspense>
                        </div>
                      ) : (
                        <p className="text-sm">{msg.content}</p>
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0 mt-1 text-xs font-bold">
                        {user?.name?.charAt(0) || "U"}
                      </div>
                    )}
                  </div>
                ))}
                {isTyping && (
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="bg-muted rounded-2xl px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Quick prompts when conversation is active */}
          {messages.length > 0 && (
            <div className="flex gap-2 px-4 py-2 overflow-x-auto border-t border-border">
              {activeInstitutionalPrompts.slice(0, 4).map((qp) => (
                <Button
                  key={qp.label}
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-xs h-7"
                  onClick={() => handleSend(qp.prompt)}
                >
                  {qp.label}
                </Button>
              ))}
            </div>
          )}

          {/* Input */}
          <CardContent className="p-3 border-t border-border">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about careers, skills, academics..."
                className="flex-1"
                disabled={isTyping}
              />
              <Button onClick={() => handleSend()} disabled={!input.trim() || isTyping} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
