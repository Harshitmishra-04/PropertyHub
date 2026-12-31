CREATE INDEX "Property_approvalStatus_type_createdAt_id_idx"
ON "Property"("approvalStatus", "type", "createdAt", "id");

CREATE INDEX "Property_approvalStatus_createdAt_id_idx"
ON "Property"("approvalStatus", "createdAt", "id");

CREATE INDEX "Property_approvalStatus_propertyType_createdAt_id_idx"
ON "Property"("approvalStatus", "propertyType", "createdAt", "id");

CREATE INDEX "Property_sellerId_createdAt_id_idx"
ON "Property"("sellerId", "createdAt", "id");

CREATE INDEX "Property_approvalStatus_price_id_idx"
ON "Property"("approvalStatus", "price", "id");

CREATE INDEX "Property_approvalStatus_area_id_idx"
ON "Property"("approvalStatus", "area", "id");

CREATE INDEX "Property_approvalStatus_bedrooms_id_idx"
ON "Property"("approvalStatus", "bedrooms", "id");
