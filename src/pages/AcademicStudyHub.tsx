import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardBanner } from "@/components/DashboardBanner";
import { StatCard } from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";
import {
  ACADEMIC_SUBJECTS,
  REFERENCE_DRIVE_FOLDER_URL,
  getAllNotes,
  getAllPyqs,
  loadStudyProgress,
  toggleStudyItemProgress,
  addFacultyCuratedNote,
  addFacultyCuratedPyq,
  filterSubjects,
  filterPyqs,
  filterNotes,
  computeStudyHubMetrics,
  type ExamType,
  type PyqRecord,
  type StudyNoteRecord,
  type StudyProgressEntry,
  type SubjectCategory,
} from "@/lib/academic/study-hub-service";
import {
  BookOpen,
  FileText,
  FolderOpen,
  Search,
  ExternalLink,
  CheckCircle2,
  Circle,
  Plus,
  GraduationCap,
  Code2,
  AlertCircle,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES: SubjectCategory[] = [
  "Mathematics",
  "Basic Sciences",
  "Core Computing",
  "Engineering Core",
  "Humanities & Design",
  "Data Science & Web",
];

export default function AcademicStudyHub() {
  const { user } = useAuth();
  const userId = user?.id || "current";
  const canCurate = user?.role === "faculty" || user?.role === "admin";

  const [activeTab, setActiveTab] = useState<"subjects" | "pyqs" | "notes">("subjects");

  // Filters
  const [subjectSearch, setSubjectSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [pyqSubjectFilter, setPyqSubjectFilter] = useState<string>("all");
  const [pyqYearFilter, setPyqYearFilter] = useState<string>("all");
  const [pyqExamFilter, setPyqExamFilter] = useState<string>("all");

  const [noteSubjectFilter, setNoteSubjectFilter] = useState<string>("all");
  const [noteSearch, setNoteSearch] = useState("");

  // Reactive catalog + progress state
  const [notes, setNotes] = useState<StudyNoteRecord[]>(() => getAllNotes());
  const [pyqs, setPyqs] = useState<PyqRecord[]>(() => getAllPyqs());
  const [progress, setProgress] = useState<Record<string, StudyProgressEntry>>(() =>
    loadStudyProgress(userId)
  );

  // Faculty Curation Forms
  const [showCurateForm, setShowCurateForm] = useState(false);
  const [curateType, setCurateType] = useState<"note" | "pyq">("note");
  const [curateSubject, setCurateSubject] = useState<string>(ACADEMIC_SUBJECTS[0].code);
  const [curateTitleOrYear, setCurateTitleOrYear] = useState("");
  const [curateExamType, setCurateExamType] = useState<ExamType>("Semester End Exam");
  const [curateSummary, setCurateSummary] = useState("");
  const [curateTopics, setCurateTopics] = useState("");
  const [curateUrl, setCurateUrl] = useState("");

  useEffect(() => {
    setProgress(loadStudyProgress(userId));
    const onUpdated = () => {
      setNotes(getAllNotes());
      setPyqs(getAllPyqs());
      setProgress(loadStudyProgress(userId));
    };
    window.addEventListener("skillintel_study_hub_updated", onUpdated);
    return () => window.removeEventListener("skillintel_study_hub_updated", onUpdated);
  }, [userId]);

  const metrics = useMemo(
    () => computeStudyHubMetrics(userId, notes, pyqs, progress),
    [userId, notes, pyqs, progress]
  );

  const filteredSubjects = useMemo(
    () =>
      filterSubjects(ACADEMIC_SUBJECTS, {
        query: subjectSearch,
        semester: semesterFilter === "all" ? "all" : Number(semesterFilter),
        category: categoryFilter === "all" ? "all" : (categoryFilter as SubjectCategory),
      }),
    [subjectSearch, semesterFilter, categoryFilter]
  );

  const filteredPyqs = useMemo(
    () =>
      filterPyqs(pyqs, {
        subjectCode: pyqSubjectFilter,
        year: pyqYearFilter,
        examType: pyqExamFilter === "all" ? "all" : (pyqExamFilter as ExamType),
      }),
    [pyqs, pyqSubjectFilter, pyqYearFilter, pyqExamFilter]
  );

  const filteredNotes = useMemo(
    () =>
      filterNotes(notes, {
        subjectCode: noteSubjectFilter,
        query: noteSearch,
      }),
    [notes, noteSubjectFilter, noteSearch]
  );

  const availableYears = useMemo(
    () => Array.from(new Set(pyqs.map((p) => p.year))).sort((a, b) => Number(b) - Number(a)),
    [pyqs]
  );

  const handleToggleItem = async (
    itemId: string,
    itemType: "subject" | "pyq" | "note",
    subjectCode: string
  ) => {
    const next = await toggleStudyItemProgress({
      userId,
      profileId: user?.profileId,
      itemId,
      itemType,
      subjectCode,
    });
    setProgress(next);
    const completed = next[itemId]?.completed;
    toast.success(
      completed
        ? "Marked as reviewed! Study progress synchronized."
        : "Unmarked from reviewed items."
    );
  };

  const handleCurateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!curateSummary.trim() || !curateTitleOrYear.trim()) {
      toast.error(
        curateType === "note"
          ? "Please provide a Module/Topic title and study summary."
          : "Please provide the exam Year and paper summary."
      );
      return;
    }

    if (curateType === "note") {
      addFacultyCuratedNote({
        subjectCode: curateSubject,
        moduleTopic: curateTitleOrYear,
        summary: curateSummary,
        keyTopics: curateTopics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        resourceUrl: curateUrl,
        curatedBy: user?.name || "Faculty",
      });
      toast.success("Study note curated and published to Academic Study Hub!");
    } else {
      addFacultyCuratedPyq({
        subjectCode: curateSubject,
        year: curateTitleOrYear,
        examType: curateExamType,
        summary: curateSummary,
        resourceUrl: curateUrl,
        solutionKeyAvailable: false,
        curatedBy: user?.name || "Faculty",
      });
      toast.success("PYQ entry added to Academic Study Hub!");
    }

    setCurateTitleOrYear("");
    setCurateSummary("");
    setCurateTopics("");
    setCurateUrl("");
    setShowCurateForm(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <DashboardBanner
          icon={BookOpen}
          title="Academic Study Hub (Subjects, PYQs & Notes)"
          description="1st-Year 22-Scheme & Data Science Core Curriculum — bridging academic coursework directly with placement skill preparation."
          actions={
            <div className="flex flex-wrap gap-2">
              <a
                href={REFERENCE_DRIVE_FOLDER_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                  <FolderOpen className="h-4 w-4 text-primary" /> Open 22-Scheme Drive
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </a>
              {canCurate && (
                <Button
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => setShowCurateForm((v) => !v)}
                >
                  <Plus className="h-4 w-4" />
                  {showCurateForm ? "Close Curation" : "Curate Note / PYQ"}
                </Button>
              )}
            </div>
          }
        />

        {/* KPI Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Academic Subjects"
            value={metrics.totalSubjects}
            subtitle={`${metrics.subjectsReviewed} marked reviewed`}
            icon={GraduationCap}
          />
          <StatCard
            title="Question Papers (PYQs)"
            value={metrics.totalPyqs}
            subtitle={`${metrics.pyqsReviewed} practiced`}
            icon={ClipboardList}
          />
          <StatCard
            title="Study Guides & Notes"
            value={metrics.totalNotes}
            subtitle={`${metrics.notesReviewed} reviewed`}
            icon={FileText}
          />
          <StatCard
            title="Academic Consistency"
            value={`${metrics.consistencyPercent}%`}
            subtitle={`${metrics.completedItems}/${metrics.totalTrackedItems} items completed`}
            icon={CheckCircle2}
          />
        </div>

        {/* Study Consistency Progress Bar */}
        <Card className="border-primary/20 bg-primary/[0.02]">
          <CardContent className="p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">
                Academic Revision &amp; Placement Preparation Progress
              </span>
              <span className="text-muted-foreground">
                Synced with{" "}
                {user?.role === "student" ? (
                  <Link to="/study-habits" className="text-primary hover:underline font-medium">
                    Study Habits
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">Student Study Habits</span>
                )}{" "}
                &amp;{" "}
                <Link to="/skills-db" className="text-primary hover:underline font-medium">
                  Skills Hub
                </Link>
              </span>
            </div>
            <Progress value={metrics.consistencyPercent} className="h-2" />
          </CardContent>
        </Card>

        {/* Faculty / Admin Curation Panel */}
        {canCurate && showCurateForm && (
          <Card className="border-primary/30">
            <CardHeader>
              <CardTitle className="text-base">
                Faculty / Admin Content Curation
              </CardTitle>
              <CardDescription className="text-xs">
                Publish verified module notes or previous year question paper metadata for your cohort.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCurateSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Material Type</Label>
                    <Select
                      value={curateType}
                      onValueChange={(v) => setCurateType(v as "note" | "pyq")}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="note">Study Note / Guide</SelectItem>
                        <SelectItem value="pyq">Previous Year Question Paper (PYQ)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Subject</Label>
                    <Select value={curateSubject} onValueChange={setCurateSubject}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACADEMIC_SUBJECTS.map((s) => (
                          <SelectItem key={s.code} value={s.code}>
                            {s.code} — {s.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {curateType === "note" ? (
                    <div className="space-y-1.5">
                      <Label className="text-xs">Module / Topic Title *</Label>
                      <Input
                        value={curateTitleOrYear}
                        onChange={(e) => setCurateTitleOrYear(e.target.value)}
                        placeholder="e.g. Module 3: Trees & Graphs"
                        className="h-9 text-xs"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label className="text-xs">Exam Year &amp; Type *</Label>
                      <div className="flex gap-2">
                        <Input
                          value={curateTitleOrYear}
                          onChange={(e) => setCurateTitleOrYear(e.target.value)}
                          placeholder="e.g. 2025"
                          className="h-9 text-xs w-24"
                        />
                        <Select
                          value={curateExamType}
                          onValueChange={(v) => setCurateExamType(v as ExamType)}
                        >
                          <SelectTrigger className="h-9 text-xs flex-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Internal Assessment">Internal Assessment</SelectItem>
                            <SelectItem value="Semester End Exam">Semester End Exam</SelectItem>
                            <SelectItem value="Model Paper">Model Paper</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Summary / Coverage Notes *</Label>
                  <Textarea
                    value={curateSummary}
                    onChange={(e) => setCurateSummary(e.target.value)}
                    rows={2}
                    placeholder="Key theorems, derivations, coding questions, or exam focus areas..."
                    className="text-xs"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {curateType === "note" && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">Key Topics (comma-separated, optional)</Label>
                      <Input
                        value={curateTopics}
                        onChange={(e) => setCurateTopics(e.target.value)}
                        placeholder="e.g. BFS, DFS, Dijkstra"
                        className="h-9 text-xs"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label className="text-xs">Reference Resource URL (optional)</Label>
                    <Input
                      value={curateUrl}
                      onChange={(e) => setCurateUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCurateForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm">
                    Publish Material
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Main Hub Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "subjects" | "pyqs" | "notes")}
          className="w-full"
        >
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="subjects" className="text-xs">
              Subjects ({ACADEMIC_SUBJECTS.length})
            </TabsTrigger>
            <TabsTrigger value="pyqs" className="text-xs">
              PYQs ({pyqs.length})
            </TabsTrigger>
            <TabsTrigger value="notes" className="text-xs">
              Notes ({notes.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: SUBJECTS CATALOG */}
          <TabsContent value="subjects" className="space-y-4 mt-4">
            <Card>
              <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="Search subject code (e.g. BMATS101), title, or skill..."
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <Select value={semesterFilter} onValueChange={setSemesterFilter}>
                  <SelectTrigger className="w-[140px] h-9 text-xs">
                    <SelectValue placeholder="Semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Semesters</SelectItem>
                    {[1, 2, 3, 4, 5, 6].map((sem) => (
                      <SelectItem key={sem} value={String(sem)}>
                        Semester {sem}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-[180px] h-9 text-xs">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {filteredSubjects.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  No subjects match your current search or semester filters.
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSubjects.map((s) => {
                  const isReviewed = Boolean(progress[s.id]?.completed);
                  return (
                    <Card
                      key={s.id}
                      className={`flex flex-col justify-between transition-colors ${
                        isReviewed ? "border-green-500/40 bg-green-500/[0.02]" : ""
                      }`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Badge variant="outline" className="text-[10px] font-mono mb-1">
                              {s.code} • Sem {s.semester}
                            </Badge>
                            <CardTitle className="text-base leading-snug">{s.title}</CardTitle>
                          </div>
                          <Badge variant="secondary" className="text-[10px] shrink-0">
                            {s.credits} Cr
                          </Badge>
                        </div>
                        <CardDescription className="text-xs line-clamp-2 pt-1">
                          {s.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-1">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className="text-[10px]">
                            {s.category}
                          </Badge>
                          {s.relatedSkills.slice(0, 3).map((sk) => (
                            <Badge key={sk} variant="secondary" className="text-[10px]">
                              {sk}
                            </Badge>
                          ))}
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-2 border-t">
                          {s.prepLinks.map((pl) => (
                            <Link key={pl.label} to={pl.route}>
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] gap-1 text-primary">
                                <Code2 className="h-3 w-3" /> {pl.label}
                              </Button>
                            </Link>
                          ))}
                          {s.driveFolderUrl && (
                            <a href={s.driveFolderUrl} target="_blank" rel="noopener noreferrer">
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] gap-1">
                                <FolderOpen className="h-3 w-3" /> Drive Folder
                              </Button>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t">
                          <Button
                            size="sm"
                            variant={isReviewed ? "default" : "outline"}
                            className="w-full h-8 text-xs gap-1.5"
                            onClick={() => handleToggleItem(s.id, "subject", s.code)}
                          >
                            {isReviewed ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Subject Reviewed
                              </>
                            ) : (
                              <>
                                <Circle className="h-3.5 w-3.5" /> Mark Reviewed
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: PREVIOUS YEAR QUESTION PAPERS (PYQs) */}
          <TabsContent value="pyqs" className="space-y-4 mt-4">
            <Card>
              <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <Select value={pyqSubjectFilter} onValueChange={setPyqSubjectFilter}>
                  <SelectTrigger className="w-[220px] h-9 text-xs">
                    <SelectValue placeholder="Filter Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Subjects</SelectItem>
                    {ACADEMIC_SUBJECTS.map((s) => (
                      <SelectItem key={s.code} value={s.code}>
                        {s.code} — {s.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={pyqYearFilter} onValueChange={setPyqYearFilter}>
                  <SelectTrigger className="w-[130px] h-9 text-xs">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {availableYears.map((yr) => (
                      <SelectItem key={yr} value={yr}>
                        {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={pyqExamFilter} onValueChange={setPyqExamFilter}>
                  <SelectTrigger className="w-[185px] h-9 text-xs">
                    <SelectValue placeholder="Exam Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Exam Types</SelectItem>
                    <SelectItem value="Semester End Exam">Semester End Exam</SelectItem>
                    <SelectItem value="Internal Assessment">Internal Assessment</SelectItem>
                    <SelectItem value="Model Paper">Model Paper</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {filteredPyqs.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  No question papers match the selected subject/year/exam filters.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredPyqs.map((pyq) => {
                  const isPracticed = Boolean(progress[pyq.id]?.completed);
                  return (
                    <Card key={pyq.id}>
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="text-[10px] font-mono">
                              {pyq.subjectCode}
                            </Badge>
                            <span className="font-semibold text-sm">{pyq.subjectTitle}</span>
                            <Badge variant="secondary" className="text-[10px]">
                              {pyq.examType} • {pyq.year}
                            </Badge>
                            {pyq.isCustom && (
                              <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                                Curated by {pyq.curatedBy}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{pyq.summary}</p>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                            <span className="text-muted-foreground">
                              Paper Status:{" "}
                              <strong
                                className={
                                  pyq.availability === "Available"
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-amber-600 dark:text-amber-400"
                                }
                              >
                                {pyq.availability}
                              </strong>
                            </span>
                            <span>•</span>
                            <span className="text-muted-foreground">
                              Answer Key:{" "}
                              <strong
                                className={
                                  pyq.solutionKeyStatus === "Available"
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-amber-600 dark:text-amber-400"
                                }
                              >
                                {pyq.solutionKeyStatus}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {pyq.availability === "Available" && pyq.resourceUrl ? (
                            <a href={pyq.resourceUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5">
                                <FolderOpen className="h-3.5 w-3.5" /> Open Paper
                              </Button>
                            </a>
                          ) : (
                            <Badge variant="outline" className="text-[11px] gap-1 text-amber-600 dark:text-amber-400">
                              <AlertCircle className="h-3 w-3" /> {pyq.availability}
                            </Badge>
                          )}
                          <Button
                            size="sm"
                            variant={isPracticed ? "default" : "secondary"}
                            className="h-8 text-xs gap-1.5"
                            onClick={() => handleToggleItem(pyq.id, "pyq", pyq.subjectCode)}
                          >
                            {isPracticed ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Practiced
                              </>
                            ) : (
                              <>
                                <Circle className="h-3.5 w-3.5" /> Mark Practiced
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB 3: NOTES & STUDY GUIDES */}
          <TabsContent value="notes" className="space-y-4 mt-4">
            <Card>
              <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search module topics, keywords, or subject..."
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <Select value={noteSubjectFilter} onValueChange={setNoteSubjectFilter}>
                  <SelectTrigger className="w-[220px] h-9 text-xs">
                    <SelectValue placeholder="All Subjects" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Subjects</SelectItem>
                    {ACADEMIC_SUBJECTS.map((s) => (
                      <SelectItem key={s.code} value={s.code}>
                        {s.code} — {s.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {filteredNotes.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  No study notes match your current filter.
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredNotes.map((note) => {
                  const isCompleted = Boolean(progress[note.id]?.completed);
                  return (
                    <Card
                      key={note.id}
                      className={isCompleted ? "border-green-500/40 bg-green-500/[0.02]" : ""}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-[10px] font-mono">
                                {note.subjectCode}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {note.subjectTitle}
                              </span>
                            </div>
                            <CardTitle className="text-sm font-semibold">
                              {note.moduleTopic}
                            </CardTitle>
                          </div>
                          <Badge
                            variant={note.availability === "Available" ? "default" : "secondary"}
                            className="text-[10px] shrink-0"
                          >
                            {note.availability}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3 text-xs">
                        <p className="text-muted-foreground">{note.summary}</p>
                        {note.keyTopics.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {note.keyTopics.map((t) => (
                              <Badge key={t} variant="secondary" className="text-[10px]">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t gap-2">
                          {note.resourceUrl ? (
                            <a href={note.resourceUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1">
                                <FolderOpen className="h-3 w-3" /> Open Drive Guide
                              </Button>
                            </a>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              {note.availability === "Pending Information"
                                ? "Attachment: Pending Information"
                                : "Built-in summary guide"}
                            </span>
                          )}
                          <Button
                            size="sm"
                            variant={isCompleted ? "default" : "outline"}
                            className="h-7 text-[11px] gap-1"
                            onClick={() => handleToggleItem(note.id, "note", note.subjectCode)}
                          >
                            {isCompleted ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> Reviewed
                              </>
                            ) : (
                              <>
                                <Circle className="h-3 w-3" /> Mark Reviewed
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
