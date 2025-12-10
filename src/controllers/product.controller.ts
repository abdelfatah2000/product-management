import { Request, Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { asyncHandler } from '../utils/asyncHandler';
import Product from '../models/product.model';
import { NotFound } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { UserRole } from '../enums';
import { ProductType } from '../enums/product-type.enum';

export const createProduct = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { sku, name, description, category, type, price, discountPrice, quantity } = req.body;
  
  const product = await Product.create({
    sku,
    name,
    description,
    category,
    type,
    price,
    discountPrice,
    quantity,
  });

  res.status(201).json({
    success: true,
    message: req.t('services:product_created_successfully'),
    data: product.toJSON(),
  });
});

export const getAllProducts = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const {
    page = 1,
    limit = 10,
    category,
    type,
    search,
    sort = 'createdAt',
    order = 'desc',
    minPrice,
    maxPrice,
    disablePagination,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page as string) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit as string) || 10));
  const offset = disablePagination ? undefined : (pageNum - 1) * limitNum;

  const where: any = {};

  if (req.userRole === UserRole.USER) {
    where.type = ProductType.PUBLIC;
  }

  if (category) {
    where.category = category;
  }

  if (type && (req.userRole === UserRole.ADMIN)) {
    where.type = type;
  }

  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) {
      where.price[Op.gte] = parseFloat(minPrice as string);
    }
    if (maxPrice) {
      where.price[Op.lte] = parseFloat(maxPrice as string);
    }
  }

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
      { category: { [Op.iLike]: `%${search}%` } },
      { sku: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const validSortFields = ['name', 'price', 'quantity', 'createdAt'];
  const sortField = (validSortFields.includes(sort as string) ? sort : 'createdAt') as string;
  const sortOrder = (order === 'asc' ? 'ASC' : 'DESC') as 'ASC' | 'DESC';

  const { count, rows } = await Product.findAndCountAll({
    where,
    ...(disablePagination ? {} : { limit: limitNum, offset }),
    order: [[sortField, sortOrder]],
  });

  const totalPages = disablePagination ? 1 : Math.ceil(count / limitNum);

  res.json({
    success: true,
    message: req.t('services:products_retrieved_successfully'),
    data: rows.map(product => product.toJSON()),
    pagination: {
      currentPage: pageNum,
      totalPages,
      totalItems: count,
      itemsPerPage: disablePagination ? count : limitNum,
      hasNextPage: disablePagination ? false : pageNum < totalPages,
      hasPreviousPage: disablePagination ? false : pageNum > 1,
    },
  });
});

export const getProductById = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;

  const product = await Product.findByPk(id);

  if (!product) {
    return next(NotFound(req, 'product'));
  }

  if (req.userRole === UserRole.USER && product.type !== ProductType.PUBLIC) {
    return next(NotFound(req, 'product'));
  }

  res.json({
    success: true,
    message: req.t('services:product_retrieved_successfully'),
    data: product.toJSON(),
  });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const updateData = req.body;

  if (updateData.sku) {
    delete updateData.sku;
  }

  const product = await Product.findByPk(id);

  if (!product) {
    return next(NotFound(req, 'product'));
  }

  await product.update(updateData);

  res.json({
    success: true,
    message: req.t('services:product_updated_successfully'),
    data: product.toJSON(),
  });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  const product = await Product.findByPk(id);

  if (!product) {
    return next(NotFound(req, 'product'));
  }

  await product.destroy();

  res.json({
    success: true,
    message: req.t('services:product_deleted_successfully'),
    data: {
      id: product.id,
      sku: product.sku,
    },
  });
});

export const getProductStats = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const products = await Product.findAll();

  const totalProducts = products.length;
  
  const totalInventoryValue = products.reduce((sum, product) => {
    return sum + (parseFloat(product.price.toString()) * product.quantity);
  }, 0);

  const totalDiscountedValue = products.reduce((sum, product) => {
    if (product.discountPrice) {
      return sum + (parseFloat(product.discountPrice.toString()) * product.quantity);
    }
    return sum;
  }, 0);

  const averagePrice = totalProducts > 0 ? totalInventoryValue / totalProducts : 0;

  const outOfStockCount = products.filter(product => product.quantity === 0).length;


  const categoryMap = new Map<string, { count: number; totalValue: number }>();
  products.forEach(product => {
    const category = product.category;
    const price = parseFloat(product.price.toString());
    const value = price * product.quantity;

    if (categoryMap.has(category)) {
      const existing = categoryMap.get(category)!;
      existing.count += 1;
      existing.totalValue += value;
    } else {
      categoryMap.set(category, { count: 1, totalValue: value });
    }
  });

  const productsByCategory = Array.from(categoryMap.entries()).map(([category, data]) => ({
    category,
    count: data.count,
    totalValue: parseFloat(data.totalValue.toFixed(2)),
  }));

  const typeMap = new Map<string, { count: number; totalValue: number }>();
  products.forEach(product => {
    const type = product.type;
    const price = parseFloat(product.price.toString());
    const value = price * product.quantity;

    if (typeMap.has(type)) {
      const existing = typeMap.get(type)!;
      existing.count += 1;
      existing.totalValue += value;
    } else {
      typeMap.set(type, { count: 1, totalValue: value });
    }
  });

  const productsByType = Array.from(typeMap.entries()).map(([type, data]) => ({
    type,
    count: data.count,
    totalValue: parseFloat(data.totalValue.toFixed(2)),
  }));

  res.json({
    success: true,
    message: req.t('services:statistics_retrieved_successfully'),
    data: {
      totalProducts,
      totalInventoryValue: parseFloat(totalInventoryValue.toFixed(2)),
      totalDiscountedValue: parseFloat(totalDiscountedValue.toFixed(2)),
      averagePrice: parseFloat(averagePrice.toFixed(2)),
      outOfStockCount,
      productsByCategory,
      productsByType,
    },
  });
});
