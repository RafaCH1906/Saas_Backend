import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { StoresModule } from './modules/stores/stores.module';
import { ProductsModule } from './modules/products/products.module';
import { ProductVariantsModule } from './modules/product-variants/product-variants.module';
import { InventoryModule } from './modules/inventory/inventory.module';

// Parte 2 Modules
import { CustomersModule } from './modules/customers/customers.module';
import { CashRegistersModule } from './modules/cash-registers/cash-registers.module';
import { CashMovementsModule } from './modules/cash-movements/cash-movements.module';
import { SalesModule } from './modules/sales/sales.module';
import { StockMovementsModule } from './modules/stock-movements/stock-movements.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { ReturnsModule } from './modules/returns/returns.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    UsersModule,
    CompaniesModule,
    StoresModule,
    ProductsModule,
    ProductVariantsModule,
    InventoryModule,

    // Parte 2
    CustomersModule,
    CashRegistersModule,
    CashMovementsModule,
    SalesModule,
    StockMovementsModule,
    TransfersModule,
    ReturnsModule,
  ],
})
export class AppModule {}
