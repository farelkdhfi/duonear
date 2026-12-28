import type {
  WrappedPlanAccess,
  WrappedTemplateInfo,
} from "./types";

export const WRAPPED_TEMPLATES: WrappedTemplateInfo[] = [
  {
    id: "soft",
    name: "Soft Story",
    minPlan: "free",
    supportsCustomColor: false,
  },
  {
    id: "bold",
    name: "Bold Wrapped",
    minPlan: "free",
    supportsCustomColor: true,
  },
  {
    id: "minimal",
    name: "Quiet Minimal",
    minPlan: "plus",
    supportsCustomColor: false,
  },
  {
    id: "noir",
    name: "Noir",
    minPlan: "plus",
    supportsCustomColor: false,
  },
  {
    id: "bloom",
    name: "Bloom",
    minPlan: "plus",
    supportsCustomColor: false,
  },
  {
    id: "night",
    name: "Night",
    minPlan: "pro",
    supportsCustomColor: false,
  },
];

export function getTemplateInfo(
  id: string,
): WrappedTemplateInfo {
  return (
    WRAPPED_TEMPLATES.find((t) => t.id === id) ??
    WRAPPED_TEMPLATES[0]
  );
}

export function canAccessWrappedTemplate(
  template: WrappedTemplateInfo,
  plan: WrappedPlanAccess,
): boolean {
  if (plan === "pro") {
    return true;
  }

  if (plan === "plus") {
    return (
      template.minPlan === "free" ||
      template.minPlan === "plus"
    );
  }

  return template.minPlan === "free";
}