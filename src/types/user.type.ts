import { Optional } from "sequelize";
import { UserRole } from "../enums";

export interface UserAttributes {
  id: number;
  email: string;
  password: string;
  refreshToken?: string;
  role: UserRole;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'role'> {}
