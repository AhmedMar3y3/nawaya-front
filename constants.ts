import { backendForHostname } from './utils/backend';

export const API_BASE_URL = backendForHostname(window.location.hostname);

export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: '/api/login',
        LOGOUT: '/api/logout',
        REGISTER: '/api/register',
    },
    PROFILE: {
        DETAILS: '/api/profile/details',
        UPDATE: '/api/profile/update',
        SUGGEST_WORKSHOPS: '/api/profile/suggest-workshops',
        ADD_REVIEW: '/api/profile/review',
        CERTIFICATE: (id: string | number) => `/api/profile/subscription/${id}/certificate`,
        INVOICE: (id: string | number) => `/api/profile/subscription/${id}/invoice`,
        PAY_CONSULTATION: (id: string | number) => `/api/profile/support-message/${id}/pay`,
        DOWNLOAD_FILE: (subId: string | number, fileId: string | number) => `/api/profile/subscriptions/${subId}/files/${fileId}/download`,
        OPEN_ONLINE_LINK: (subscriptionId: string | number) => `/api/profile/open-online-link/${subscriptionId}`,
    },
    GENERAL: {
        COUNTRIES: '/api/countries',
        SETTINGS: '/api/home/settings',
        WORKSHOPS: '/api/workshops',
        EARLIEST_WORKSHOP: '/api/home/earliest-workshop',
        ANNUAL_PACKAGE_WORKSHOPS: '/api/annual-package-workshops',
    },
    DRHOPE: {
        VIDEOS: '/api/drhope/videos',
        ALL_VIDEOS: '/api/drhope/all-videos',
        GALLERY: '/api/drhope/gallery',
        INSTAGRAM_LIVES: '/api/drhope/instagram-lives',
        PARTNERS: '/api/drhope/partners',
        PRODUCTS: '/api/drhope/products',
        REVIEWS: '/api/drhope/reviews',
        PRESS: '/api/drhope/press',
        LETTERS: '/api/drhope/letters',
        SUPPORT: '/api/drhope/support',
        IMPORTANT_FILES: '/api/drhope/important-files',
    },
    CART: {
        ADD: '/api/cart/add',
        SUMMARY: '/api/cart/summary',
        UPDATE: '/api/cart/update',
        REMOVE_ITEM: '/api/cart/delete-item',
    },
    ORDERS: {
        SUMMARY: '/api/orders/summary',
        CREATE: '/api/orders/create',
    },
    SUBSCRIPTIONS: {
        CREATE: '/api/subscriptions/create',
        CREATE_YEARLY: '/api/subscriptions/create-yearly',
        PROCESS: '/api/subscriptions/process-payment',
        BUY_CHARITY: '/api/subscriptions/buy-charity',
        PROCESS_CHARITY: '/api/subscriptions/process-charity',
    },
    NOTIFICATIONS: {
        GET_ALL: '/api/notifications',
        MARK_AS_READ: (id: string | number) => `/api/notifications/${id}/read`,
        DELETE: (id: string | number) => `/api/notifications/${id}`,
    },
    // إشعارات الجوال (Web Push): نقاط يجهّزها الخادم، والواجهة لا تُظهر شيئًا حتى يتوفر المفتاح العام.
    PWA_INSTALL: '/api/pwa/install',
    PUSH: {
        VAPID_KEY: '/api/push/vapid-key',
        SUBSCRIBE: '/api/push/subscribe',
        UNSUBSCRIBE: '/api/push/unsubscribe',
    }
};


