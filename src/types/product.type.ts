import { Optional } from "sequelize";
import { ProductType } from "../enums/product-type.enum";

export interface ProductAttributes {
  id: number;
  sku: string;
  name: string;
  description?: string;
  category: string;
  type: ProductType;
  price: number;
  discountPrice?: number;
  quantity: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ProductCreationAttributes extends Optional<ProductAttributes, 'id' | 'description' | 'discountPrice' | 'createdAt' | 'updatedAt'> {}
