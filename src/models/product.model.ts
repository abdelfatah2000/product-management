import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';
import { ProductAttributes, ProductCreationAttributes } from '../types/product.type';
import { ProductType } from '../enums/product-type.enum';
import { AppError } from '../middleware/errorHandler';

class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  public id!: number;
  public sku!: string;
  public name!: string;
  public description?: string;
  public category!: string;
  public type!: ProductType;
  public price!: number;
  public discountPrice?: number;
  public quantity!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Product.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  sku: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM(...Object.values(ProductType)),
    allowNull: false,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  discountPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
}, {
  sequelize,
  tableName: 'products',
  timestamps: true,
  hooks: {
    beforeCreate: (product: Product) => {
      if (product.discountPrice !== null && product.discountPrice !== undefined) {
        const discountValue = parseFloat(product.discountPrice.toString());
        const priceValue = parseFloat(product.price.toString());
        if (!isNaN(discountValue) && !isNaN(priceValue) && discountValue >= priceValue) {
          throw new AppError(
            'Discount price must be strictly less than price',
            400,
            'errors:discount_price_invalid'
          );
        }
      }
    },
    beforeUpdate: (product: Product) => {
      if (product.discountPrice !== null && product.discountPrice !== undefined) {
        const discountValue = parseFloat(product.discountPrice.toString());
        const priceValue = parseFloat(product.price.toString());
        if (!isNaN(discountValue) && !isNaN(priceValue) && discountValue >= priceValue) {
          throw new AppError(
            'Discount price must be strictly less than price',
            400,
            'errors:discount_price_invalid'
          );
        }
      }
    }
  }
});

export default Product;

