import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { options } from './options';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');

export default new DataSource({ ...options, url: process.env.DATABASE_URL });
