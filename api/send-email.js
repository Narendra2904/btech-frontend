import { handleSendEmailRequest } from "../lib/email.js";

export default async function handler(req, res) {
  return handleSendEmailRequest(req, res);
}
