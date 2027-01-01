import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/index.tsx"),
  route("list", "routes/list.tsx"),
  route("lucky", "routes/lucky.tsx"),
  route("recommend", "routes/recommend.tsx"),
  route("*", "routes/$.tsx"),
] satisfies RouteConfig;
