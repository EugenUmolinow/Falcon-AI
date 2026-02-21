import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { fromZodError } from "zod-validation-error";

export function validateRequest(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error: any) {
      const validationError = fromZodError(error);
      res.status(400).json({ 
        error: "Validation error", 
        details: validationError.toString() 
      });
    }
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.query);
      next();
    } catch (error: any) {
      const validationError = fromZodError(error);
      res.status(400).json({ 
        error: "Validation error", 
        details: validationError.toString() 
      });
    }
  };
}
