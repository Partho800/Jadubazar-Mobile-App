/**
 * Dynamic Products & Catalog Data Registry
 * Ready for pure API consumption. Zero local JSON dependency.
 */

export const foodData: any = {};
export const ecommerceData: any = {};
export const groceryData: any = {};
export const pharmacyData: any = {};
export const servicesData: any = {};
export const productsData: any = {
  food: foodData,
  ecommerce: ecommerceData,
  grocery: groceryData,
  pharmacy: pharmacyData,
  services: servicesData,
};

export default productsData;
