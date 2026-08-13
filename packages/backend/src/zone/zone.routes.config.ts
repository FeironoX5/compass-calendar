import { type Application } from "express";
import { verifySession } from "@backend/auth/session/session.middleware";
import { CommonRoutesConfig } from "@backend/common/common.routes.config";
import zoneController from "./controllers/zone.controller";

export class ZoneRoutes extends CommonRoutesConfig {
  constructor(app: Application) {
    super(app, "ZoneRoutes");
  }

  configureRoutes(): Application {
    this.app
      .route("/api/zone")
      .all(verifySession())
      .get(zoneController.list)
      .post(zoneController.create);

    this.app
      .route("/api/zone/:id")
      .all(verifySession())
      .put(zoneController.replace)
      .delete(zoneController.delete);

    return this.app;
  }
}
