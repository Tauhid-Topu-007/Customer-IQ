import axios from "axios";
import { env } from "../config/env.js";

const client = axios.create({
  baseURL: `${env.mlUrl}/api/v1`, timeout: 30000,
  headers: env.mlKey ? { "X-Internal-Key": env.mlKey } : {},
});
const PATHS = { churn: "/predict/churn", clv: "/predict/clv", purchase: "/predict/purchase", segment: "/segment" };

export async function mlPredict(type, features, explain = false) {
  try {
    const { data } = await client.post(PATHS[type], { features, explain });
    return data;
  } catch (e) {
    const status = e.response?.status;
    const detail = e.response?.data?.detail || e.message;
    const err = new Error(`ML service: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
    err.status = status === 422 ? 422 : status === 503 ? 503 : 502;
    throw err;
  }
}
export const mlModels = async () => (await client.get("/models")).data;
