export function getAiRecommendationErrorMessage(error) {
  const status = error && typeof error === "object" && "status" in error
    ? error.status
    : undefined;

  if (status === 402) {
    return "AI recommendations are temporarily unavailable. Please try again later.";
  }
  if (status === null) {
    return "AI recommendations could not reach the service. Please try again.";
  }
  if (typeof status === "number") {
    return `AI recommendations could not be loaded (HTTP ${status}). Please try again.`;
  }
  return "AI recommendations could not be loaded. Please try again.";
}
