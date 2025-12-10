import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

const translateJoiError = (req: Request, error: Joi.ValidationErrorItem): string => {
  const fieldName = error.path[error.path.length - 1] as string;
  const errorType = error.type;

  let validationKey = '';
  let params: Record<string, any> = {};
  
  if (errorType === 'any.required' || errorType === 'string.empty') {
    validationKey = `${fieldName}.required`;
  } else if (errorType === 'string.email') {
    validationKey = `${fieldName}.invalid`;
  } else if (errorType === 'string.pattern.base') {
    validationKey = `${fieldName}.pattern`;
  } else if (errorType === 'string.min') {
    validationKey = `${fieldName}.min`;
    params.min = error.context?.limit;
  } else if (errorType === 'string.max') {
    validationKey = `${fieldName}.max`;
    params.max = error.context?.limit;
  } else if (errorType === 'number.base') {
    validationKey = `${fieldName}.invalid`
  } else if (errorType === 'number.positive') {
    validationKey = `${fieldName}.positive`;
  } else if (errorType === 'number.integer') {
    validationKey = `${fieldName}.integer`
  } else if (errorType === 'number.min') {
    validationKey = `${fieldName}.min`;
    params.min = error.context?.limit;
  } else if (errorType === 'number.max') {
    validationKey = `${fieldName}.max`;
    params.max = error.context?.limit;
  }else if (errorType === 'any.only') {
    validationKey = `${fieldName}.invalid`;
  } else if (errorType === 'any.forbidden' || errorType === 'any.unknown') {
    validationKey = `${fieldName}.forbidden`;
  }else if (errorType === 'any.custom') {
    const customErrorCode = error.context?.key || error.message;
    if (customErrorCode === 'discountPrice.lessThanPrice') {
      validationKey = 'discountPrice.lessThanPrice';
    } else {
      const translationKey = `validation:${customErrorCode || fieldName}.custom`;
      const translated = req.t(translationKey, { returnObjects: false });
      if (translated !== translationKey && typeof translated === 'string') {
        return translated;
      }
      return error.message;
    }
  } else if (errorType === 'object.min') {
    validationKey = 'update.minFields';
  } else {

    const translationKey = `validation:${fieldName}.${errorType.split('.')[1] || 'invalid'}`;
    const translated = req.t(translationKey, { returnObjects: false });
    if (translated !== translationKey && typeof translated === 'string') {
      return translated;
    }
    return error.message;
  }
  

  const translationKey = `validation:${validationKey}`;
  const translated = req.t(translationKey, params);
  

  if (translated === translationKey || typeof translated !== 'string') {
    return error.message;
  }
  
  return translated;
};

export const validate = (schema: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: Array<{ field: string; message: string }> = [];
    

    if (schema.body) {
      const { error, value } = schema.body.validate(req.body, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => ({
          field: `${detail.path.join('.')}`,
          message: translateJoiError(req, detail),
        })));
      } else {
        req.body = value;
      }
    }
    

    if (schema.query) {
      const { error, value } = schema.query.validate(req.query, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => ({
          field: `${detail.path.join('.')}`,
          message: translateJoiError(req, detail),
        })));
      } else {

        Object.assign(req.query, value);
      }
    }
    

    if (schema.params) {
      const { error, value } = schema.params.validate(req.params, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => ({
          field: `${detail.path.join('.')}`,
          message: translateJoiError(req, detail),
        })));
      } else {
        Object.assign(req.params, value);
      }
    }
    
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: req.t('errors:validation_error'),
        error: {
          code: 'VALIDATION_ERROR',
          details: {
            errors,
          },
        },
      });
    }
    
    next();
  };
};