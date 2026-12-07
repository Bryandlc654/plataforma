-- Borrar un producto arrastraba (ON DELETE CASCADE) sus líneas de todos los pedidos ya hechos:
-- los pedidos quedaban con total pero sin productos. Ahora la base lo impide (RESTRICT); la API
-- desactiva el producto en lugar de borrarlo cuando ya tiene ventas.
ALTER TABLE `order_items` DROP FOREIGN KEY `order_items_product_id_fkey`;
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
