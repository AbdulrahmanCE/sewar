/**
 * B11 — the friendly lead agent the client works with in each App Builder stage (role name + picture + one-liner).
 * NEVER the technical handles (@bildfast-…), models or tokens. The Fixer joins from stage 3 on. Implementation
 * has a single lead ("Implementation Consultant") shown with the Senaiy mark, no picker.
 */
import type { Loc } from "@/data/types";
import businessAnalyst from "@/assets/builder-agents/agent-business-analyst.png";
import solutionPlanner from "@/assets/builder-agents/agent-solution-planner.png";
import screenDesigner from "@/assets/builder-agents/agent-screen-designer.png";
import dataEngineer from "@/assets/builder-agents/agent-data-engineer.png";
import qualityTester from "@/assets/builder-agents/agent-quality-tester.png";
import performanceEngineer from "@/assets/builder-agents/agent-performance-engineer.png";
import releaseManager from "@/assets/builder-agents/agent-release-manager.png";
import fixer from "@/assets/builder-agents/agent-fixer.png";

const L = (ar: string, en: string): Loc => ({ ar, en });

export interface BuilderAgent { id: string; name: Loc; role: Loc; img: string }

export const BUILDER_AGENTS: Record<string, BuilderAgent> = {
  business_analyst: { id: "business_analyst", name: L("محلل الأعمال", "Business Analyst"), role: L("يفهم ما تحتاجه ويدوّنه", "Understands what you need and writes it down"), img: businessAnalyst },
  solution_planner: { id: "solution_planner", name: L("مخطّط الحلول", "Solution Planner"), role: L("يحوّله إلى خطة: سجلات وشاشات وأدوار", "Turns it into a plan: records, screens, roles"), img: solutionPlanner },
  screen_designer: { id: "screen_designer", name: L("مصمّم الشاشات", "Screen Designer"), role: L("يصمّم ويبني كل شاشة", "Designs and builds every screen"), img: screenDesigner },
  data_engineer: { id: "data_engineer", name: L("مهندس البيانات", "Data Engineer"), role: L("يجعل الشاشات تحفظ وتحمّل سجلات حقيقية", "Makes screens save and load real records"), img: dataEngineer },
  quality_tester: { id: "quality_tester", name: L("مختبِر الجودة", "Quality Tester"), role: L("يختبر كل سيناريو وكل صلاحية", "Tests every scenario and permission"), img: qualityTester },
  performance_engineer: { id: "performance_engineer", name: L("مهندس الأداء", "Performance Engineer"), role: L("يجعل كل شاشة سريعة", "Makes every screen fast"), img: performanceEngineer },
  release_manager: { id: "release_manager", name: L("مدير الإطلاق", "Release Manager"), role: L("يجهّزه وينشره", "Gets it ready and publishes it"), img: releaseManager },
  fixer: { id: "fixer", name: L("المصلِّح", "Fixer"), role: L("يجد الأخطاء ويصلحها", "Finds and fixes errors"), img: fixer },
};

/** The lead agent for each stage, by its STAGE_KEYS key (BuildScreen) — stage 1..7. */
export const STAGE_LEAD: Record<string, string> = {
  st_business: "business_analyst",
  st_plan: "solution_planner",
  st_screens: "screen_designer",
  st_data: "data_engineer",
  st_testing: "quality_tester",
  st_speed: "performance_engineer",   // "Speed" is now "Performance"
  st_golive: "release_manager",
};
export const stageLead = (stageKey: string): BuilderAgent => BUILDER_AGENTS[STAGE_LEAD[stageKey] ?? "business_analyst"];
/** The Fixer is available from stage 3 (Screens) on. */
export const fixerFromStage = 3;
