// Cliente HTTP compartilhado: monta URL, headers, tags e registra erros 5xx.
import http from 'k6/http';
import { ENV } from '../config/env.js';
import { errosAplicacao } from './metrics.js';

function buildParams(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  // `name` agrupa URLs dinâmicas (ex.: /products/123) numa única série;
  // `endpoint` é usada nos thresholds de SLO por endpoint.
  return { headers, tags: { endpoint, name: endpoint } };
}

function track(res, endpoint) {
  if (res.status >= 500) errosAplicacao.add(1, { endpoint });
  return res;
}

export function get(path, endpoint, token) {
  return track(http.get(`${ENV.BASE_URL}${path}`, buildParams(endpoint, token)), endpoint);
}

export function post(path, body, endpoint, token) {
  return track(
    http.post(`${ENV.BASE_URL}${path}`, body ? JSON.stringify(body) : null, buildParams(endpoint, token)),
    endpoint,
  );
}

export function patch(path, body, endpoint, token) {
  return track(http.patch(`${ENV.BASE_URL}${path}`, JSON.stringify(body), buildParams(endpoint, token)), endpoint);
}

export function del(path, endpoint, token) {
  return track(http.del(`${ENV.BASE_URL}${path}`, null, buildParams(endpoint, token)), endpoint);
}
