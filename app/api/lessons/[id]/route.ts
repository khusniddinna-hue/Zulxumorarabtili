import { loadLesson } from "@/lib/lessons";
import { intParam, userRoute } from "@/lib/route";

export const GET = userRoute(({ user, params }) => loadLesson(intParam(params.id), user));
