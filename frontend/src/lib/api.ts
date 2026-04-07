import axios from 'axios';
import type {
  Portfolio, Trade, ItemPrice, PriceSnapshot,
  OptionQuote, ArchivedSession
} from '../types';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const login = (username: string, password: string) =>
  api.post<{ token: string; username: string }>('/auth/login', { username, password });

export const register = (username: string, password: string) =>
  api.post<{ token: string; username: string }>('/auth/register', { username, password });

// Portfolio
export const getPortfolio = () => api.get<Portfolio>('/portfolio');
export const createPortfolio = (startingGold: number) =>
  api.post('/portfolio/create', { startingGold });
export const resetPortfolio = () => api.post('/portfolio/reset');
export const getPortfolioHistory = () => api.get<ArchivedSession[]>('/portfolio/history');

// Prices
export const getPrices = () => api.get<ItemPrice[]>('/prices');
export const getItemPrice = (itemId: number) => api.get<ItemPrice>(`/prices/${itemId}`);
export const getPriceHistory = (itemId: number) =>
  api.get<PriceSnapshot[]>(`/prices/${itemId}/history`);

// Trading
export const spotBuy = (itemId: number, quantity: number) =>
  api.post('/trade/buy', { itemId, quantity });
export const spotSell = (itemId: number, quantity: number) =>
  api.post('/trade/sell', { itemId, quantity });
export const openShort = (itemId: number, quantity: number) =>
  api.post('/trade/short/open', { itemId, quantity });
export const closeShort = (shortId: number) =>
  api.post('/trade/short/close', { shortId });
export const buyOption = (
  itemId: number, strikePrice: number, quantity: number,
  expiryHours: number, optionType: 'call' | 'put'
) => api.post('/trade/option/buy', { itemId, strikePrice, quantity, expiryHours, optionType });
export const getOptionQuote = (
  itemId: number, strikePrice: number, expiryHours: number, optionType: string
) => api.get<OptionQuote>('/trade/option/quote', {
  params: { itemId, strikePrice, expiryHours, optionType }
});
export const placeOrder = (
  itemId: number, quantity: number, triggerPrice: number,
  orderType: string, side: string
) => api.post('/trade/order', { itemId, quantity, triggerPrice, orderType, side });
export const cancelOrder = (orderId: number) =>
  api.delete(`/trade/order/${orderId}`);
export const getTradeHistory = (page = 1, pageSize = 50) =>
  api.get<{ trades: Trade[]; total: number; page: number }>('/trade/history', {
    params: { page, pageSize }
  });

export default api;
