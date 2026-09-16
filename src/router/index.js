import { createRouter, createWebHistory } from "vue-router";

export default createRouter({
    history: createWebHistory(),
    scrollBehavior(to, from, savedPosition) {
        return savedPosition || { top: 0 };
    },
    routes: [
        { path: "/", name: "home", component: () => import("../views/HomeView.vue") },
        { path: "/provinces", name: "provinces", component: () => import("../views/Provinces.vue") },
        { path: "/map", name: "map", component: () => import("../views/Map.vue") },
        { path: "/provinces/:provinceNameSlug", name: "province-detail", component: () => import("../views/ProvinceDetail.vue") },
        { path: "/provinces/:provinceNameSlug/wards", name: "wards", component: () => import("../views/Wards.vue") },
        // Keep old bookmarks useful after removing the Place pages.
        { path: "/provinces/:provinceNameSlug/wards/:wardCode/places", redirect: to => ({ name: "wards", params: { provinceNameSlug: to.params.provinceNameSlug } }) },
        { path: "/provinces/:provinceNameSlug/places/:placeId", redirect: to => ({ name: "wards", params: { provinceNameSlug: to.params.provinceNameSlug } }) },
    ]
}); 
