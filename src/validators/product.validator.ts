import Joi from "joi";
import { ProductType } from "../enums/product-type.enum";

const skuPattern = /^[A-Za-z0-9_-]{3,50}$/;

export const createProductSchema = Joi.object({
  sku: Joi.string().pattern(skuPattern).min(3).max(50).required(),
  name: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().max(1000).allow("", null).optional(),
  category: Joi.string().trim().min(2).max(100).required(),
  type: Joi.string()
    .valid(...Object.values(ProductType))
    .required(),
  price: Joi.number().positive().precision(2).required(),
  discountPrice: Joi.number()
    .min(0)
    .precision(2)
    .optional()
    .allow(null)
    .custom((value, helpers) => {
      const parent = helpers.state.ancestors[0];
      const price = parent?.price;
      if (value !== null && value !== undefined && price !== undefined) {
        if (parseFloat(value) >= parseFloat(price)) {
          return helpers.error("discountPrice.lessThanPrice", { value });
        }
      }
      return value;
    }),
  quantity: Joi.number().integer().min(0).required(),
});

export const updateProductSchema = Joi.object({
  sku: Joi.string().forbidden(),
  name: Joi.string().trim().min(3).max(200).optional(),
  description: Joi.string().max(1000).allow("", null).optional(),
  category: Joi.string().trim().min(2).max(100).optional(),
  type: Joi.string()
    .valid(...Object.values(ProductType))
    .optional(),
  price: Joi.number().positive().precision(2).optional(),
  discountPrice: Joi.number()
    .min(0)
    .precision(2)
    .optional()
    .allow(null)
    .custom((value, helpers) => {
      const parent = helpers.state.ancestors[0];
      const price = parent?.price;
      if (value !== null && value !== undefined && price !== undefined) {
        if (parseFloat(value) >= parseFloat(price)) {
          return helpers.error("discountPrice.lessThanPrice", { value });
        }
      }
      return value;
    }),
  quantity: Joi.number().integer().min(0).optional(),
}).min(1);

export const getProductsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
  category: Joi.string().optional(),
  type: Joi.string().valid(...Object.values(ProductType)).optional(),
  search: Joi.string().optional(),
  sort: Joi.string().valid('name', 'price', 'quantity', 'createdAt').optional().default('createdAt'),
  order: Joi.string().valid('asc', 'desc').optional().default('desc'),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  disablePagination: Joi.boolean().optional().default(false),
});
