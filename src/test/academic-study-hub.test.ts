import { describe, it, expect, beforeEach } from "vitest";
import {
  ACADEMIC_SUBJECTS,
  REFERENCE_DRIVE_FOLDER_URL,
  getAllNotes,
  getAllPyqs,
  filterSubjects,
  filterPyqs,
  filterNotes,
  toggleStudyItemProgress,
  computeStudyHubMetrics,
  addFacultyCuratedNote,
  addFacultyCuratedPyq,
} from "@/lib/academic/study-hub-service";
import { isInstitutionalRole } from "@/lib/career-stage";

describe("Academic Study Hub & 4-Role Academic-to-Placement Bridge", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("includes all 15 referenced 22-Scheme 1st Year & Web subjects plus higher CS/DS subjects", () => {
    const requiredTitlesOrCodes = [
      "BMATS101",
      "BMATS201",
      "BPHYS102",
      "BCHES202/102",
      "BPOPS103/203",
      "BESCK104B",
      "BESCK204A",
      "BCEDK103",
      "BETCK105H",
      "Innovation and Design Thinking (IDT)",
      "BICO107",
      "BENGK106",
      "BKSKK107",
      "BKBKK107",
      "Web Programming",
    ];

    requiredTitlesOrCodes.forEach((token) => {
      const found = ACADEMIC_SUBJECTS.some(
        (s) => s.code === token || s.title === token
      );
      expect(found, `Missing catalog entry for ${token}`).toBe(true);
    });

    const driveSubjects = ACADEMIC_SUBJECTS.filter(
      (s) => s.driveFolderUrl === REFERENCE_DRIVE_FOLDER_URL
    );
    expect(driveSubjects.length).toBeGreaterThanOrEqual(15);
  });

  it("filters subjects, PYQs, and notes accurately without fabricating missing files", () => {
    const sem1Math = filterSubjects(ACADEMIC_SUBJECTS, {
      query: "Mathematics",
      semester: 1,
      category: "Mathematics",
    });
    expect(sem1Math.length).toBe(1);
    expect(sem1Math[0].code).toBe("BMATS101");

    const allPyqs = getAllPyqs();
    const internalPapers = filterPyqs(allPyqs, {
      examType: "Internal Assessment",
    });
    expect(internalPapers.length).toBeGreaterThan(0);
    // Missing internal papers must honestly report Pending Information / Unavailable
    expect(
      internalPapers.some(
        (p) =>
          (p.availability === "Pending Information" || p.availability === "Unavailable") &&
          !p.resourceUrl
      )
    ).toBe(true);

    const webNotes = filterNotes(getAllNotes(), {
      subjectCode: "WEB202/358",
      query: "DOM",
    });
    expect(webNotes.length).toBe(1);
    expect(webNotes[0].subjectTitle).toBe("Web Programming");
  });

  it("persists student subject, PYQ, and note review progress cleanly without NaN metrics", async () => {
    const userId = "demo-student-id";
    const initial = computeStudyHubMetrics(userId);
    expect(initial.completedItems).toBe(0);
    expect(Number.isNaN(initial.consistencyPercent)).toBe(false);

    await toggleStudyItemProgress({
      userId,
      itemId: ACADEMIC_SUBJECTS[0].id,
      itemType: "subject",
      subjectCode: ACADEMIC_SUBJECTS[0].code,
    });
    await toggleStudyItemProgress({
      userId,
      itemId: getAllPyqs()[0].id,
      itemType: "pyq",
      subjectCode: getAllPyqs()[0].subjectCode,
    });
    await toggleStudyItemProgress({
      userId,
      itemId: getAllNotes()[0].id,
      itemType: "note",
      subjectCode: getAllNotes()[0].subjectCode,
    });

    const after = computeStudyHubMetrics(userId);
    expect(after.subjectsReviewed).toBe(1);
    expect(after.pyqsReviewed).toBe(1);
    expect(after.notesReviewed).toBe(1);
    expect(after.completedItems).toBe(3);
    expect(after.consistencyPercent).toBeGreaterThan(0);
    expect(Number.isNaN(after.consistencyPercent)).toBe(false);

    // Toggle off resets item cleanly
    await toggleStudyItemProgress({
      userId,
      itemId: ACADEMIC_SUBJECTS[0].id,
      itemType: "subject",
      subjectCode: ACADEMIC_SUBJECTS[0].code,
    });
    const afterUnmark = computeStudyHubMetrics(userId);
    expect(afterUnmark.subjectsReviewed).toBe(0);
  });

  it("allows faculty to curate new study notes and PYQ records immediately", () => {
    const beforeNotesCount = getAllNotes().length;
    const beforePyqsCount = getAllPyqs().length;

    const note = addFacultyCuratedNote({
      subjectCode: "BMATS101",
      moduleTopic: "Module 5: Modular Arithmetic Revision Sheet",
      summary: "Euler theorem and Fermat's little theorem solved examples.",
      keyTopics: ["Modular Inverse", "CRT"],
      curatedBy: "Prof. Faculty Demo",
    });
    expect(note.isCustom).toBe(true);
    expect(getAllNotes().length).toBe(beforeNotesCount + 1);

    const pyq = addFacultyCuratedPyq({
      subjectCode: "BPOPS103/203",
      year: "2025",
      examType: "Internal Assessment",
      summary: "IA-1 C pointers & recursion problem set.",
      curatedBy: "Prof. Faculty Demo",
    });
    expect(pyq.isCustom).toBe(true);
    expect(pyq.availability).toBe("Pending Information");
    expect(getAllPyqs().length).toBe(beforePyqsCount + 1);
  });

  it("restricts Academic Study Hub / institutional bridge access to institutional roles only", () => {
    expect(isInstitutionalRole("student")).toBe(true);
    expect(isInstitutionalRole("faculty")).toBe(true);
    expect(isInstitutionalRole("placement")).toBe(true);
    expect(isInstitutionalRole("admin")).toBe(true);
    expect(isInstitutionalRole("job_seeker")).toBe(false);
  });
});
