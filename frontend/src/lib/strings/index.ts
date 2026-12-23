/** Merges every area's strings. Each fan-out area owns ONE file here; this index + i18n.ts are not edited. */
import common from "./common";
import overview from "./overview";
import subscription from "./subscription";
import build from "./build";
import agents from "./agents";
import marketplace from "./marketplace";
import site from "./site";
import system from "./system";
import requests from "./requests";
import implementation from "./implementation";
import deliverables from "./deliverables";
import restructure from "./restructure";
import support from "./support";
import projects from "./projects";
import aiagents from "./aiagents";
import impl2 from "./impl2";
import copilot from "./copilot";
import landing from "./landing";
import onboarding2 from "./onboarding2";
import onboarding3 from "./onboarding3";
import onboarding4 from "./onboarding4";
import onboarding5 from "./onboarding5";
import onboarding6 from "./onboarding6";
import onboarding7 from "./onboarding7";
import onboarding9 from "./onboarding9";
import iwork from "./iwork";
import impl7 from "./impl7";
import impl12 from "./impl12";
import auth from "./auth";

const areas = [common, overview, subscription, build, agents, marketplace, site, system, requests, implementation, deliverables, restructure, support, projects, aiagents, impl2, copilot, landing, onboarding2, onboarding3, onboarding4, onboarding5, onboarding6, onboarding7, onboarding9, iwork, impl7, impl12, auth];

export const areaStrings = {
  ar: Object.assign({}, ...areas.map((a) => a.ar)) as Record<string, string>,
  en: Object.assign({}, ...areas.map((a) => a.en)) as Record<string, string>,
};
