import { Global, Module } from "@nestjs/common";
import { PaypalClient } from "./paypal.client";
import { PayphoneClient } from "./payphone.client";

/** Clientes de pasarelas compartidos por plataforma (planes, dominios) y tiendas de los owners. */
@Global()
@Module({
  providers: [PaypalClient, PayphoneClient],
  exports: [PaypalClient, PayphoneClient],
})
export class PaymentGatewaysModule {}
