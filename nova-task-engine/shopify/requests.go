package shopify

func (t *ShopifyTask) ShopifyAtcRequest(item ShopifyItem) ShopfyCheckoutResult {
	success := false
	return ShopfyCheckoutResult{Success: success}
}

func (t *ShopifyTask) ShopifyPlaceOrderRequest() ShopfyCheckoutResult {
	success := false
	return ShopfyCheckoutResult{Success: success}
}
