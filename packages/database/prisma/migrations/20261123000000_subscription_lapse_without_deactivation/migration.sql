-- Antes, al vencer un plan de pago se desactivaba el tenant (is_active = 0). Eso impedía que el
-- owner iniciara sesión para renovar. Ahora el vencimiento solo marca
-- settings.subscriptionLapsedAt y el panel queda limitado a Facturación hasta que pague.
-- Se migran los tenants que quedaron desactivados por ese motivo: inactivos, sin suscripción
-- activa y con una suscripción suspendida.
UPDATE `tenants` t
SET
  t.`is_active` = 1,
  t.`settings` = JSON_SET(
    COALESCE(t.`settings`, JSON_OBJECT()),
    '$.subscriptionLapsedAt',
    DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z')
  )
WHERE t.`is_active` = 0
  AND t.`deleted_at` IS NULL
  AND EXISTS (SELECT 1 FROM `subscriptions` s WHERE s.`tenant_id` = t.`id` AND s.`status` = 'suspended')
  AND NOT EXISTS (SELECT 1 FROM `subscriptions` s2 WHERE s2.`tenant_id` = t.`id` AND s2.`status` = 'active');
