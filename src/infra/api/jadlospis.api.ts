import { ENDPOINTS, REFERERS } from "../../shared/constants.js";
import type { HttpClient } from "../http/client.js";

export type MealPlanRequest = {
  childId: string;
  weekOffset: number;
};

export type MealPlanResponse = {
  d?: {
    ListK?: unknown[];
  };
};

export async function fetchMealPlan(http: HttpClient, req: MealPlanRequest): Promise<MealPlanResponse> {
  return http.postJson<MealPlanResponse>(ENDPOINTS.mealPlan, {
    idDziecko: req.childId,
    tydzien: req.weekOffset,
  }, {
    headers: {
      Referer: new URL(REFERERS.mealPlan, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
  });
}
