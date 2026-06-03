import request from 'supertest';
import { createApp } from '../../src/app';

export function getTestApp() {
  return createApp();
}

export function getTestAgent() {
  return request(getTestApp());
}
