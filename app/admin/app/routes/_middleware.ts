import { createRoute } from "honox/factory";
import { accessAuth } from "../middleware/access-auth";

// NOTE: admin の全ルートで Access の JWT を検証する
export default createRoute(accessAuth);
