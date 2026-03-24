const bytenode = require('bytenode');
const v8 = require('v8');
// const {console} = require('../functions/console')

const Client = require("../tls/client");
const {
	randomUUID
} = require('crypto');

module.exports = {
	walmartATC,
	walmartGetCheckoutPage,
	walmartPayment,
	wmInit,
	wmIssueTicket,
	wmValidateTickets,
	clearWMCart,
	buyNowWM
}

const {
	encrypt
} = require('./encrypter');

function updateTaskStatus(task, status) {
	process.send({
		type: 'updateTaskStatus',
		task: task,
		status: status
	})
}

const {
	sendWalmartCartedWebhook
} = require('../webhooks');

const {
	storeCarted
} = require('../analytics');

function front_logger(text, status) {
	process.send({
		type: 'front_logger',
		text: text,
		status: status
	})
}

const {
	timer,
	getNewHeaders,
	getFormattedTime,
	replaceCookieValue,
	getCookieValue,
	getNewPX3
} = require('../functions/functions');


async function changeToShipping(task, itemId) {
	try {
		await changeProxy(task);

		var randID = randomUUID();
		var headers = [
			["accept", "application/json"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/json"],
			["device_profile_ref_id", randomUUID()],
			["sec-fetch-dest", "empty"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-site", "same-origin"],
			["wm_mp", "true"],
			["wm_page_url", `https://www.walmart.com/ip/~/${task.sku}?step=cart`],
			["wm_qos.correlation_id", randID],
			["x-apollo-operation-name", "updateFulfillmentOption"],
			["x-enable-server-timing", "1"],
			["x-latency-trace", "1"],
			["x-o-ccm", "server"],
			["x-o-correlation-id", randID],
			["x-o-gql-query", "mutation updateFulfillmentOption"],
			["x-o-platform", "rweb"],
			["x-o-platform-version", "main-110-416e81"],
			["x-o-segment", "oaoh"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString],
			["referrer", `https://www.walmart.com/ip/~/${task.sku}?step=cart`]
		];

		//randomize headers then set UA and match sec-ch-ua
		headers = getNewHeaders(headers);

		await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.walmart.com/orchestra/cartxo/graphql`,
			body: `{\"query\":\"mutation updateFulfillmentOption( $input:UpdateFulfillmentOptionInput! $includePartialFulfillmentSwitching:Boolean! = false $enableAEBadge:Boolean! = false $includeQueueing:Boolean! = false $includeExpressSla:Boolean! = false ){updateFulfillmentOption(input:$input){...CartFragment}}fragment CartFragment on Cart{id checkoutable customer{id isGuest}cartGiftingDetails{isGiftOrder hasGiftEligibleItem isAddOnServiceAdjustmentNeeded isWalmartProtectionPlanPresent isAppleCarePresent}addressMode migrationLineItems{quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}lineItems{id quantity quantityString quantityLabel isPreOrder isGiftEligible displayAddOnServices createdDateTime discounts{key displayValue displayLabel value terms subType}isWplusEarlyAccess isEventActive eventType selectedAddOnServices{offerId quantity groupType isGiftEligible error{code upstreamErrorCode errorMsg}}bundleComponents{offerId quantity product{name usItemId imageInfo{thumbnailUrl}}}registryId fulfillmentPreference selectedVariants{name value}priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...lineItemPriceInfoFragment}wasPrice{...lineItemPriceInfoFragment}unitPrice{...lineItemPriceInfoFragment}linePrice{...lineItemPriceInfoFragment}}product{name usItemId imageInfo{thumbnailUrl}addOnServices{serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData giftEligible}}}itemType offerId sellerId sellerName hasSellerBadge orderLimit orderMinLimit weightUnit weightIncrement salesUnit salesUnitType sellerType isAlcohol fulfillmentType fulfillmentSpeed fulfillmentTitle classType rhPath availabilityStatus brand category{categoryPath}departmentName configuration snapEligible preOrder{isPreOrder}badges @include(if:$enableAEBadge){...BadgesFragment}}registryInfo{registryId registryType}wirelessPlan{planId mobileNumber postPaidPlan{...postpaidPlanDetailsFragment}}fulfillmentSourcingDetails{currentSelection requestedSelection fulfillmentBadge}availableQty expiresAt @include(if:$includeQueueing) showExpirationTimer @include(if:$includeQueueing)}fulfillment{intent accessPoint{...accessPointFragment}reservation{...reservationFragment}storeId displayStoreSnackBarMessage homepageBookslotDetails{title subTitle expiryText expiryTime slotExpiryText}deliveryAddress{addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups{...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label deliveryDate sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...accessPointFragment}reservation{...reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...accessPointFragment}reservation{...reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}isSpecialEvent @include(if:$enableAEBadge)}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...accessPointFragment}reservation{...reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability{isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}}priceDetails{subTotal{...priceTotalFields}fees{...priceTotalFields}taxTotal{...priceTotalFields}grandTotal{...priceTotalFields}belowMinimumFee{...priceTotalFields}minimumThreshold{value displayValue}ebtSnapMaxEligible{displayValue value}balanceToMinimumThreshold{value displayValue}}affirm{isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}checkoutableWarnings{code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}fragment postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...postpaidPlanPriceFragment}devicePlan{price{...postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...deviceDataPlanFragment}}fragment deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...postpaidPlanPriceFragment}planDetails{price{...postpaidPlanPriceFragment}frequency name}agreements{...agreementFragment}}fragment postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment agreementFragment on CarrierAgreement{name type format value docTitle label}fragment priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment lineItemPriceInfoFragment on Price{displayValue value}fragment accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment reservationFragment on Reservation{expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}nodeAccessType accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available sla @include(if:$includeExpressSla){value displayValue}slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember isPaidMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}fragment BadgesFragment on UnifiedBadge{flags{__typename...on BaseBadge{id text key query}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought criteria{name value}}}labels{__typename...on BaseBadge{id text key}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought}}tags{__typename...on BaseBadge{id text key}}}\",\"variables\":{\"input\":{\"cartId\":\"${task.cartid}\",\"fulfillmentOption\":\"SHIPPING\",\"itemIds\":[\"${itemId}\"]},\"includePartialFulfillmentSwitching\":true,\"enableAEBadge\":false,\"includeQueueing\":false,\"includeExpressSla\":false}}`,
			headers: headers,
			method: "POST"
		});
		console.log(`${task.id} | Successfully set fullfiment option to shipping.`);
	} catch (err) {
		console.log(`${task.id} | ${err.message}`);
	}
}

async function walmartATC(task) {
	try {
		await changeProxy(task);

		var randID = randomUUID();
		var headers = [
			["accept", "application/json"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/json"],
			["device_profile_ref_id", randomUUID()],
			["sec-fetch-dest", "empty"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-site", "same-origin"],
			["wm_mp", "true"],
			["wm_page_url", `https://www.walmart.com/ip/seort/${task.sku}`],
			["wm_qos.correlation_id", randID],
			["x-apollo-operation-name", "MergeAndGetCart"],
			["x-enable-server-timing", "1"],
			["x-latency-trace", "1"],
			["x-o-ccm", "server"],
			["x-o-correlation-id", randID],
			["x-o-gql-query", "mutation MergeAndGetCart"],
			["x-o-platform", "rweb"],
			["x-o-platform-version", "main-95-173f44"],
			["x-o-segment", "oaoh"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString],
			["referer", `https://www.walmart.com/ip/seort/${task.sku}`]
		];

		headers = getNewHeaders(headers);

		let res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.walmart.com/orchestra/cartxo/graphql`,
			body: "{\"query\":\"mutation MergeAndGetCart( $input:MergeAndGetCartInput! $detailed:Boolean! $includePartialFulfillmentSwitching:Boolean! = false ){mergeAndGetCart(input:$input){id checkoutable customer{id isGuest}addressMode lineItems{id quantity quantityString quantityLabel createdDateTime displayAddOnServices selectedAddOnServices{offerId quantity groupType error{code upstreamErrorCode errorMsg}}isPreOrder @include(if:$detailed) bundleComponents @include(if:$detailed){offerId quantity}selectedVariants @include(if:$detailed){name value}registryId registryInfo{registryId registryType}fulfillmentPreference priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...merge_lineItemPriceInfoFragment}wasPrice{...merge_lineItemPriceInfoFragment}unitPrice{...merge_lineItemPriceInfoFragment}linePrice{...merge_lineItemPriceInfoFragment}}product{itemType offerId isAlcohol name @include(if:$detailed) sellerType usItemId addOnServices{serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData}}}imageInfo @include(if:$detailed){thumbnailUrl}sellerId @include(if:$detailed) sellerName @include(if:$detailed) hasSellerBadge @include(if:$detailed) orderLimit @include(if:$detailed) orderMinLimit @include(if:$detailed) weightUnit @include(if:$detailed) weightIncrement @include(if:$detailed) salesUnit salesUnitType fulfillmentType @include(if:$detailed) fulfillmentSpeed @include(if:$detailed) fulfillmentTitle @include(if:$detailed) classType @include(if:$detailed) rhPath @include(if:$detailed) availabilityStatus @include(if:$detailed) brand @include(if:$detailed) category @include(if:$detailed){categoryPath}departmentName @include(if:$detailed) configuration @include(if:$detailed) snapEligible @include(if:$detailed) preOrder @include(if:$detailed){isPreOrder}}wirelessPlan @include(if:$detailed){planId mobileNumber postPaidPlan{...merge_postpaidPlanDetailsFragment}}fulfillmentSourcingDetails @include(if:$detailed){currentSelection requestedSelection fulfillmentBadge}}fulfillment{intent accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}storeId displayStoreSnackBarMessage homepageBookslotDetails{title subTitle expiryText expiryTime slotExpiryText}deliveryAddress{addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups @include(if:$detailed){...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod @include(if:$detailed)}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability @include(if:$detailed){isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}}priceDetails{subTotal{value displayValue label @include(if:$detailed) key @include(if:$detailed) strikeOutDisplayValue @include(if:$detailed) strikeOutValue @include(if:$detailed)}fees @include(if:$detailed){...merge_priceTotalFields}taxTotal @include(if:$detailed){...merge_priceTotalFields}grandTotal @include(if:$detailed){...merge_priceTotalFields}belowMinimumFee @include(if:$detailed){...merge_priceTotalFields}minimumThreshold @include(if:$detailed){value displayValue}ebtSnapMaxEligible @include(if:$detailed){displayValue value}}affirm @include(if:$detailed){isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}migrationLineItems @include(if:$detailed){quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}checkoutableErrors{code shouldDisableCheckout itemIds}checkoutableWarnings @include(if:$detailed){code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}}fragment merge_lineItemPriceInfoFragment on Price{displayValue value}fragment merge_postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...merge_postpaidPlanPriceFragment}devicePlan{price{...merge_postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...merge_deviceDataPlanFragment}}fragment merge_deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...merge_postpaidPlanPriceFragment}planDetails{price{...merge_postpaidPlanPriceFragment}frequency name}agreements{...merge_agreementFragment}}fragment merge_postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment merge_agreementFragment on CarrierAgreement{name type format value docTitle label}fragment merge_priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment merge_accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment merge_reservationFragment on Reservation{expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}\",\"variables\":{\"input\":{\"cartId\":null,\"strategy\":\"MERGE\"},\"detailed\":false}}",
			headers: headers,
			method: "POST"
		});
		//console.log(res.headers.headers)
		// console.log(res.body);
		if (res.body.includes("You don't have permission to access")) {
			updateTaskStatus(task.id, "Proxy Banned");
			console.log(`${task.id} | Proxy banned in group: ${task.proxy_list.name}`);
			front_logger(`${task.id} | Proxy banned in group: ${task.proxy_list.name}`, 'error');
			return 'failed';
		}
		res.body = JSON.parse(res.body);
		if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
			updateTaskStatus(task.id, "Captcha");
			if (task.captchaSolveAttempts < 5) {
				task.captchaSolveAttempts++;
				var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
				if (capRes.success) {
					task.billing_profile.cookieString = capRes.cookieString;
					return await walmartATC(task);
				} else {
					console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
					console.log('failed to solve captcha');
					return 'failed';
				}
			} else {
				console.log('solved 10 captchas and failed')
				console.log(res.body.redirectUrl)
				return 'failed';
			}
		}
		task.cartid = res.body.data.mergeAndGetCart.id;
		//console.log(task.cartid)
		randID = randomUUID();
		headers = [
			["accept", "application/json"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/json"],
			["device_profile_ref_id", randomUUID()],
			["sec-fetch-dest", "empty"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-site", "same-origin"],
			["wm_mp", "true"],
			["wm_page_url", `https://www.walmart.com/ip/~/${task.sku}`],
			["wm_qos.correlation_id", randID],
			["x-apollo-operation-name", "updateItems"],
			["x-enable-server-timing", "1"],
			["x-latency-trace", "1"],
			["x-o-ccm", "server"],
			["x-o-correlation-id", randID],
			["x-o-gql-query", "mutation updateItems"],
			["x-o-platform", "rweb"],
			["x-o-platform-version", "main-95-173f44"],
			["x-o-segment", "oaoh"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString]
		];

		headers = getNewHeaders(headers);

		res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.walmart.com/orchestra/home/graphql`,
			body: JSON.stringify({
				"query": "mutation updateItems( $input:UpdateItemsInput! $detailed:Boolean! = false $includePartialFulfillmentSwitching:Boolean! = false $enableAEBadge:Boolean! = false $includeQueueing:Boolean! = false $includeExpressSla:Boolean! = false ){updateItems(input:$input){id checkoutable customer @include(if:$detailed){id isGuest}cartGiftingDetails{isGiftOrder hasGiftEligibleItem isAddOnServiceAdjustmentNeeded isWalmartProtectionPlanPresent isAppleCarePresent}addressMode migrationLineItems @include(if:$detailed){quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}lineItems{id quantity quantityString quantityLabel isGiftEligible createdDateTime displayAddOnServices isWplusEarlyAccess isEventActive eventType discounts{key displayValue displayLabel value terms subType}selectedAddOnServices{offerId quantity groupType isGiftEligible error{code upstreamErrorCode errorMsg}}isPreOrder @include(if:$detailed) bundleComponents{offerId quantity product @include(if:$detailed){name usItemId imageInfo{thumbnailUrl}}}registryId registryInfo{registryId registryType}fulfillmentPreference selectedVariants @include(if:$detailed){name value}priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...merge_lineItemPriceInfoFragment}wasPrice{...merge_lineItemPriceInfoFragment}unitPrice{...merge_lineItemPriceInfoFragment}linePrice{...merge_lineItemPriceInfoFragment}}product{name @include(if:$detailed) usItemId addOnServices @include(if:$detailed){serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData giftEligible}}}imageInfo @include(if:$detailed){thumbnailUrl}itemType offerId sellerId @include(if:$detailed) sellerName @include(if:$detailed) hasSellerBadge @include(if:$detailed) orderLimit orderMinLimit weightUnit @include(if:$detailed) weightIncrement @include(if:$detailed) salesUnit salesUnitType sellerType @include(if:$detailed) isAlcohol @include(if:$detailed) fulfillmentType @include(if:$detailed) fulfillmentSpeed @include(if:$detailed) fulfillmentTitle @include(if:$detailed) classType @include(if:$detailed) rhPath @include(if:$detailed) availabilityStatus @include(if:$detailed) brand @include(if:$detailed) category @include(if:$detailed){categoryPath}departmentName @include(if:$detailed) configuration @include(if:$detailed) snapEligible @include(if:$detailed) preOrder @include(if:$detailed){isPreOrder}badges @include(if:$enableAEBadge){...BadgesFragment}}wirelessPlan @include(if:$detailed){planId mobileNumber postPaidPlan{...merge_postpaidPlanDetailsFragment}}fulfillmentSourcingDetails @include(if:$detailed){currentSelection requestedSelection fulfillmentBadge}expiresAt @include(if:$includeQueueing) showExpirationTimer @include(if:$includeQueueing)}fulfillment{intent @include(if:$detailed) accessPoint @include(if:$detailed){...merge_accessPointFragment}reservation @include(if:$detailed){...merge_reservationFragment}storeId @include(if:$detailed) displayStoreSnackBarMessage homepageBookslotDetails @include(if:$detailed){title subTitle expiryText expiryTime slotExpiryText}deliveryAddress @include(if:$detailed){addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups @include(if:$detailed){...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod @include(if:$detailed)}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}isSpecialEvent @include(if:$enableAEBadge)}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability @include(if:$detailed){isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}}priceDetails{subTotal{value displayValue label @include(if:$detailed) key @include(if:$detailed) strikeOutDisplayValue @include(if:$detailed) strikeOutValue @include(if:$detailed)}fees @include(if:$detailed){...merge_priceTotalFields}taxTotal @include(if:$detailed){...merge_priceTotalFields}grandTotal @include(if:$detailed){...merge_priceTotalFields}belowMinimumFee @include(if:$detailed){...merge_priceTotalFields}minimumThreshold @include(if:$detailed){value displayValue}ebtSnapMaxEligible @include(if:$detailed){displayValue value}balanceToMinimumThreshold @include(if:$detailed){value displayValue}}affirm @include(if:$detailed){isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}checkoutableErrors @include(if:$detailed){code shouldDisableCheckout itemIds}checkoutableWarnings @include(if:$detailed){code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}}fragment merge_postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...merge_postpaidPlanPriceFragment}devicePlan{price{...merge_postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...merge_deviceDataPlanFragment}}fragment merge_deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...merge_postpaidPlanPriceFragment}planDetails{price{...merge_postpaidPlanPriceFragment}frequency name}agreements{...merge_agreementFragment}}fragment merge_postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment merge_agreementFragment on CarrierAgreement{name type format value docTitle label}fragment merge_priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment merge_lineItemPriceInfoFragment on Price{displayValue value}fragment merge_accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment merge_reservationFragment on Reservation{expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available sla @include(if:$includeExpressSla){value displayValue}slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember isPaidMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}fragment BadgesFragment on UnifiedBadge{flags{__typename...on BaseBadge{id text key query}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought criteria{name value}}}labels{__typename...on BaseBadge{id text key}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought}}tags{__typename...on BaseBadge{id text key}}}",
				"variables": {
					"input": {
						"cartId": task.cartid,
						"items": [{
							"offerId": task.offerID,
							"quantity": task.item_quantity,
							"additionalInfo": {
								"addOnServices": []
							}
						}]
					},
					"detailed": false,
					"includePartialFulfillmentSwitching": true,
					"enableAEBadge": true,
					"includeQueueing": true,
					"includeExpressSla": true
				}
			}),
			headers: headers,
			method: "POST"
		});
		//console.log(res.headers.headers)
		try {
			res.body = JSON.parse(res.body);
			if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
				updateTaskStatus(task.id, "Captcha");
				if (task.captchaSolveAttempts < 5) {
					task.captchaSolveAttempts++;
					var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
					if (capRes.success) {
						task.billing_profile.cookieString = capRes.cookieString;
						return await walmartATC(task);
					} else {
						console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
						console.log('failed to solve captcha');
						return 'failed';
					}
				} else {
					console.log('solved 10 captchas and failed')
					console.log(res.body.redirectUrl)
					return 'failed';
				}
			}
			//console.log(JSON.parse(res.body).data)
			task.itemId = res.body.data.updateItems.lineItems[0].id;
		} catch (err) {
			console.log(err); //temp
			if (typeof res.body.errors !== 'undefined' && res.body.errors[0].message == 'Item Unavailable') {
				console.log(task.id + ' | ' + task.sku + ' | ' + 'ATC Failed - Item OOS');
				front_logger(`${task.id + ' | ' + task.sku} | ATC Failed - Item OOS`, 'warning');

			} else {
				front_logger(`${task.id + ' | ' + task.sku} | ATC Failed - Error`, 'error');

				console.log(task.id + ' | ' + task.sku + ' | ' + 'ATC Failed - Error');
				//console.log(res);
			}
			return 'failed';
		}
		if (typeof res.body.errors === 'undefined' && res.body.data.updateItems.operationalErrors.length == 0) {
			task.checkout_type = task.wmtype;
			sendWalmartCartedWebhook(task.settings.discord_webhook, task)
			storeCarted(task);
			return {
				status: 'success'
			};
		} else {
			console.log(task.id + ' | atc error')
			return {
				status: 'failed'
			};
		}
	} catch (err) {
		console.log(err);
		try {
			//console.log(res.headers)
		} catch (error) {
			console.log(error)
		}
		//console.log(res.body)
		return {
			status: 'failed'
		};
	}
}

// async function walmartGetCRT(task) {
//   try {
//     //console.log(task)
//     if (task.billing_profile.cookieString.indexOf('hasCRT=1') == -1) {
//       task.billing_profile.cookiesObject.push({
//         name: 'hasCRT',
//         value: '1'
//       });
//     }
//     var res = await axios.request({
//       "url": "https://www.walmart.com/cart",
//       "headers": {
//         "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
//         "accept-language": "en-US,en;q=0.9",
//         "sec-ch-ua": task.secchua,
//         'user-agent': task.billing_profile.user_agent.string,
//         "sec-ch-ua-mobile": "?0",
//         "sec-fetch-dest": "document",
//         "sec-fetch-mode": "navigate",
//         "sec-fetch-site": "same-origin",
//         "sec-fetch-user": "?1",
//         "service-worker-navigation-preload": "true",
//         "upgrade-insecure-requests": "1",
//         "cookie": task.billing_profile.cookieString
//       },
//       "referrer": "https://www.walmart.com/?action=SignIn&rm=true",
//       "referrerPolicy": "strict-origin-when-cross-origin",
//       "data": null,
//       "method": "GET",
//       "mode": "cors"
//     });
//     var rescookies = res.headers.headers['set-cookie'];
//     rescookies.map(cookie => {
//       if (cookie.indexOf('CRT=') != -1 && cookie.indexOf('hasCRT=') == -1) {
//         task.billing_profile.cookiesObject.push({
//           name: 'CRT',
//           value: cookie.split('=')[1].split(';')[0]
//         });
//       } else if (cookie.indexOf('CXO_CART_ST=') != -1) {
//         task.billing_profile.cookiesObject.push({
//           name: 'CXO_CART_ST',
//           value: cookie.split('=')[1].split(';')[0]
//         });
//       } else if (cookie.indexOf('com.wm.reflector=') != -1) {
//         task.billing_profile.cookiesObject.push({
//           name: 'com.wm.reflector',
//           value: cookie.split('=')[1].split(';')[0]
//         });
//       }
//     })
//     var newCookieString = '';
//     task.billing_profile.cookiesObject.map(cookie => {
//       newCookieString = newCookieString + cookie.name + '=' + cookie.value + ';'
//     })
//     task.billing_profile.cookieString = newCookieString;
//     fs.writeFileSync(__dirname + '/../dataDumps/result1_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', err.response.body, function () {})
//   } catch (err) {
//     console.log(err)
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult1_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function () {});
//   }
// }

// async function walmartGetPCID(task) {
//   try {
//     if (task.billing_profile.cookieString.indexOf('hasPCID=1') == -1) {
//       task.billing_profile.cookiesObject.push({
//         name: 'hasPCID',
//         value: '1'
//       });
//     }
//     var res = await axios.request({
//       "url": "https://www.walmart.com/api/checkout/v3/contract?page=CHECKOUT_VIEW",
//       "headers": {
//         "accept": "application/json, text/javascript, */*; q=0.01",
//         "accept-language": "en-US,en;q=0.9",
//         "content-type": "application/json",
//         "sec-fetch-dest": "empty",
//         "sec-fetch-mode": "cors",
//         "sec-fetch-site": "same-origin",
//         "sec-ch-ua": task.secchua,
//         'user-agent': task.billing_profile.user_agent.string,
//         "wm_cvv_in_session": "true",
//         "wm_vertical_id": "0",
//         "cookie": task.billing_profile.cookieString
//       },
//       "referrer": "https://www.walmart.com/checkout/",
//       "referrerPolicy": "strict-origin-when-cross-origin",
//       "data": `{\"storeList\":[{\"id\":\"4141\"},{\"id\":\"3372\"},{\"id\":\"3013\"},{\"id\":\"1712\"},{\"id\":\"90067\"},{\"id\":\"1536\"},{\"id\":\"5831\"},{\"id\":\"1390\"},{\"id\":\"4669\"},{\"id\":\"5670\"}],\"postalCode\":\"${task.billing_profile.zip}\",\"city\":\"${task.billing_profile.city}\",\"state\":\"${task.billing_profile.state}\",\"isZipLocated\":true,\"crt:CRT\":\"\",\"customerId:CID\":\"\",\"customerType:type\":\"\",\"affiliateInfo:com.wm.reflector\":\"\"}`,
//       "method": "POST",
//       "mode": "cors"
//     });
//     task.billing_profile.cookiesObject.push({
//       name: 'PCID',
//       value: res.data.id
//     });
//     var newCookieString = '';
//     task.billing_profile.cookiesObject.map(cookie => {
//       newCookieString = newCookieString + cookie.name + '=' + cookie.value + ';'
//     })
//     task.billing_profile.cookieString = newCookieString;
//     fs.writeFileSync(__dirname + '/../dataDumps/result3_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', err.response.body, function () {});
//     return 'success';
//   } catch (err) {
//     console.log('getPCID error')
//     console.log(err.response.body);
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult3_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function () {});
//     return 'failed';
//   }
// }

async function walmartGetCheckoutPage(task) {
	try {
		await changeProxy(task);

		var randID = randomUUID();
		var headers = [
			["accept", "application/json"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/json"],
			["device_profile_ref_id", randomUUID()],
			["sec-fetch-dest", "empty"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-site", "same-origin"],
			["wm_mp", "true"],
			["wm_qos.correlation_id", randID],
			["x-apollo-operation-name", "CreateContract"],
			["x-enable-server-timing", "1"],
			["x-latency-trace", "1"],
			["x-o-ccm", "server"],
			["x-o-correlation-id", randID],
			["x-o-gql-query", "mutation CreateContract"],
			["x-o-market", "us"],
			["x-o-platform", "rweb"],
			["x-o-platform-version", "main-253-ebbb47"],
			["x-o-segment", "oaoh"],
			["x-o-tp-phase", "tp5"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString],
			["referer", `https://www.walmart.com/checkout/review-order?cartId=${task.cartid}`]
		];

		headers = getNewHeaders(headers);
		//checkwplusEnabled
		let res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.walmart.com/orchestra/cartxo/graphql`,
			body: JSON.stringify({
				"query": "mutation CreateContract( $createContractInput:CreatePurchaseContractInput! $promosEnable:Boolean! $wplusEnabled:Boolean! ){createPurchaseContract(input:$createContractInput){...ContractFragment}}fragment ContractFragment on PurchaseContract{id associateDiscountStatus addressMode tenderPlanId papEbtAllowed allowedPaymentGroupTypes cartCustomerContext{membershipData{isActiveMember status isActiveMember}}cartCustomerContext @include(if:$wplusEnabled){isMembershipOptedIn isEligibleForFreeTrial paymentData{hasCreditCard hasPaymentCardOnFile}membershipData{isPaidMember}}cartCustomerContext @skip(if:$wplusEnabled){paymentData{hasPaymentCardOnFile}membershipData{isPaidMember}}checkoutError{code errorData{__typename...on OutOfStock{offerId}__typename...on UnavailableOffer{offerId}__typename...on ItemExpired{offerId}__typename...on ItemQuantityAdjusted{offerId requestedQuantity adjustedQuantity}}operationalErrorCode message}checkoutableWarnings{code itemIds}allocationStatus payments{id paymentType cardType lastFour isDefault cvvRequired preferenceId paymentPreferenceId paymentHandle expiryMonth expiryYear firstName lastName email amountPaid cardImage cardImageAlt isLinkedCard capOneReward{credentialId redemptionUrl redemptionRate redemptionMethod rewardPointsBalance rewardPointsSelected rewardAmountSelected}remainingBalance{displayValue value}}order{id status orderVersion mobileNumber}terms{alcoholAccepted bagFeeAccepted smsOptInAccepted marketingEmailPrefOptIn}donationDetails{charityEIN charityName amount{displayValue value}acceptDonation}lineItems{...LineItemFields}tippingDetails{suggestedAmounts{value displayValue}maxAmount{value displayValue}selectedTippingAmount{value displayValue}}customer{id firstName lastName isGuest email phone}fulfillment{deliveryDetails{deliveryInstructions deliveryOption}pickupChoices{isSelected fulfillmentType accessType accessMode accessPointId}deliveryAddress{...AddressFields}alternatePickupPerson{...PickupPersonFields}primaryPickupPerson{...PickupPersonFields}fulfillmentItemGroups{...FulfillmentItemGroupsFields}}priceDetails{subTotal{...PriceDetailRowFields}totalItemQuantity fees{...PriceDetailRowFields}taxTotal{...PriceDetailRowFields}grandTotal{...PriceDetailRowFields}belowMinimumFee{...PriceDetailRowFields}authorizationAmount{...PriceDetailRowFields}weightDebitTotal{...PriceDetailRowFields}discounts{...PriceDetailRowFields}otcDeliveryBenefit{...PriceDetailRowFields}ebtSnapMaxEligible{...PriceDetailRowFields}ebtCashMaxEligible{...PriceDetailRowFields}hasAmountUnallocated affirm{__typename message{...AffirmMessageFields}}}checkoutGiftingDetails{isCheckoutGiftingOptin isWalmartProtectionPlanPresent isAppleCarePresent isRestrictedPaymentPresent giftMessageDetails{giftingMessage recipientEmail recipientName senderName}}promotions @include(if:$promosEnable){displayValue promoId terms}serverTime showPromotions @include(if:$promosEnable) errors{code message lineItems{...LineItemFields}}}fragment LineItemFields on LineItem{id quantity quantityString quantityLabel accessibilityQuantityLabel isPreOrder isWplusEarlyAccess isEventActive eventType fulfillmentSourcingDetails{currentSelection requestedSelection}packageQuantity priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{displayValue value}linePrice{displayValue value}preDiscountedLinePrice{displayValue value}wasPrice{displayValue value}unitPrice{displayValue value}}isSubstitutionSelected isGiftEligible expiresAt showExpirationTimer selectedVariants{name value}product{...ProductFields}discounts{key label value @include(if:$promosEnable) terms subType displayValue @include(if:$promosEnable) displayLabel}wirelessPlan{planId mobileNumber __typename postPaidPlan{...postpaidPlanDetailsFragment}}selectedAddOnServices{offerId quantity groupType}registryInfo{registryId registryType}}fragment postpaidPlanDetailsFragment on PostPaidPlan{__typename espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...postpaidPlanPriceFragment}devicePlan{__typename price{...postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...deviceDataPlanFragment}}fragment deviceDataPlanFragment on DeviceDataPlan{__typename carrierName planType expiryTime activationFee{...postpaidPlanPriceFragment}planDetails{__typename price{...postpaidPlanPriceFragment}frequency name}agreements{...agreementFragment}}fragment postpaidPlanPriceFragment on PriceDetailRow{__typename key label displayValue value strikeOutDisplayValue strikeOutValue info{__typename title message}}fragment agreementFragment on CarrierAgreement{__typename name type format value docTitle label}fragment preOrderFragment on PreOrder{streetDate streetDateDisplayable streetDateType isPreOrder preOrderMessage preOrderStreetDateMessage}fragment AddressFields on Address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}fragment PickupPersonFields on PickupPerson{id firstName lastName email}fragment PriceDetailRowFields on PriceDetailRow{__typename key label displayValue value strikeOutValue strikeOutDisplayValue info{__typename title message}}fragment AccessPointFields on AccessPoint{id name assortmentStoreId displayName timeZone address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}isTest allowBagFee bagFeeValue isExpressEligible fulfillmentOption instructions nodeAccessType}fragment ReservationFields on Reservation{id expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime endTime fulfillmentType slotMetadata slotExpiryTime available slaInMins sla{value displayValue}maxItemAllowed supportedTimeZone}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone}}}fragment AffirmMessageFields on AffirmMessage{__typename description termsUrl imageUrl monthlyPayment termLength isZeroAPR}fragment FulfillmentItemGroupsFields on FulfillmentItemGroup{...on SCGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds isSpecialEvent startDate endDate itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate isUnscheduledDeliveryEligible shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault}}hasMadeShippingChanges slaGroups{__typename label deliveryDate warningLabel sellerGroups{__typename id name isProSeller type shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod}}}}...on AutoCareCenter{__typename defaultMode startDate endDate accBasketType collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}}fragment ProductFields on Product{id name usItemId itemType imageInfo{thumbnailUrl}category{categoryPath}offerId orderLimit orderMinLimit weightIncrement weightUnit averageWeight salesUnitType availabilityStatus isSubstitutionEligible isAlcohol configuration hasSellerBadge sellerId sellerName sellerType annualEvent preOrder{...preOrderFragment}badges{flags{__typename id key text}}addOnServices{serviceType groups{groupType services{selectedDisplayName offerId currentPrice{priceString}}}}}",
				"variables": {
					"createContractInput": {
						"cartId": task.cartid
					},
					"promosEnable": true,
					"wplusEnabled": true
				}
			}),
			headers: headers,
			method: "POST"
		});
		//console.log(res.data)
		res.body = JSON.parse(res.body);
		if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
			//LOCATION = CAPTCHA (/blocked?url=Lw==&uuid=d36828c9-5c50-11ec-ad65-657a79577056&vid=&g=b)
			console.log(res);
			if (task.captchaSolveAttempts < 5) {
				task.captchaSolveAttempts++;
				var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
				console.log(`${task.id} | ${task.sku} | captcha success: ${capRes.success}`);
				front_logger(`${task.id} | ${task.sku} | captcha success: ${capRes.success}`, 'good');

				if (capRes.success) {
					task.billing_profile.cookieString = capRes.cookieString;
					return await walmartGetCheckoutPage(task);
				} else {
					console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
					console.log('failed to solve captcha');
					return 'failed';
				}
			} else {
				console.log('solved 10 captchas and failed')
				console.log(res.headers.headers.location[0])
				return 'failed';
			}
		} else if (typeof res.body.errors !== 'undefined') {
			console.log(`${task.id} | ${task.sku} | ${res.body.errors[0].message}`);
			switch (res.body.errors[0].message) {
				case 'Accesspoint details required for Store delivery/pickup items.':
					await changeToShipping(task, task.itemId);
					if (typeof task.shippingChangeAttempts === 'undefined') {
						task.shippingChangeAttempts = 0;
					} else {
						task.shippingChangeAttempts++;
					}
					if (task.shippingChangeAttempts < 5) {
						return await walmartGetCheckoutPage(task);
					} else {
						return 'failed';
					}
					break;
				case 'Item is no longer in stock.':
					return 'failed';
					break;
				default:
					return 'failed';
					break;
			}
		}
		task.preferenceId = res.body.data.createPurchaseContract.payments[0].preferenceId;
		task.purchaseTotal = res.body.data.createPurchaseContract.priceDetails.grandTotal.displayValue.substr(1);
		var rescookies = res.headers.headers['set-cookie'];
		rescookies.map(cookie => {
			if (cookie.indexOf('AZ_ST_PC=') != -1 && cookie.indexOf('hasCRT=') == -1) {
				task.billing_profile.cookiesObject.push({
					name: 'AZ_ST_PC',
					value: cookie.split('=')[1].split(';')[0]
				});
				task.AZ_ST_PC = cookie.split('=')[1].split('%')[0];
				task.billing_profile.cookieString = replaceCookieValue(task.billing_profile.cookieString, "AZ_ST_PC", cookie.split('=')[1]);
			}
		})
		//console.log(task.AZ_ST_PC)
		try {
			if (res.body.data.createPurchaseContract.lineItems[0].fulfillmentSourcingDetails.currentSelection !== "SHIPPING") {
				await changeToShipping(task, res.body.data.createPurchaseContract.lineItems[0].id);
			}

		} catch (err) {
			console.log(err);
		}
	} catch (err) {
		console.log(`walmartGetCheckoutPage Error:`)
		console.log(err);
	}
}

// async function walmartStep1(task) {
//   try {
//     var res = await axios.request({
//       "url": "https://www.walmart.com/api/checkout/v3/contract/:PCID/fulfillment",
//       "headers": {
//         "accept": "application/json, text/javascript, */*; q=0.01",
//         "content-type": "application/json",
//         "inkiru_precedence": "false",
//         "sec-ch-ua": task.secchua,
//         'user-agent': task.billing_profile.user_agent.string,
//         "sec-ch-ua-mobile": "?0",
//         "wm_cvv_in_session": "true",
//         "wm_vertical_id": "0",
//         "cookie": task.billing_profile.cookieString
//       },
//       "referrer": "https://www.walmart.com/checkout/",
//       "referrerPolicy": "strict-origin-when-cross-origin",
//       "data": `{\"groups\":[{\"fulfillmentOption\":\"${task.fulfillmentOption}\",\"itemIds\":[\"${task.itemid}\"],\"shipMethod\":\"${task.shipMethod}\"}]}`,
//       "method": "POST",
//       "mode": "cors"
//     });
//     fs.writeFileSync(__dirname + '/../dataDumps/result5_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', res.body, function(){});
//   } catch (err) {
//     console.log('step1');
//     console.log(err.message);
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult5_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function(){});
//   }
// }

// async function walmartStep2(task) {
//   try {
//     let res = await axios.request({
//       "url":"https://www.walmart.com/orchestra/cartxo/graphql",
//         "headers": {
//           "accept": "application/json",
//           "accept-language": "en-US,en;q=0.9",
//           "content-type": "application/json",
//           "device_profile_ref_id": "IRC7q3rlZfqHrEXdQUqOuW8sb6jq9HtkPCPO",
//           "sec-fetch-dest": "empty",
//           "sec-fetch-mode": "cors",
//           "sec-fetch-site": "same-origin",
//           "traceparent": "00-c11b5a3bb18697cbec47e0124c26b88e-9dbad224473eb6d8-00",
//           "wm_mp": "true",
//           "wm_page_url": "https://www.walmart.com/ip/Anker-PowerLine-Select-USB-C-Nylon-Braided-Lightning-6ft-Apple-MFi-Certified-iPhone-12-11-11-Pro-11-Pro-Max-X-XS-XR-XS-Max-8-8-Plus-Supports-Power-De/468270684?step=cart&ss=selectAddress&checkout=true",
//           "wm_qos.correlation_id": "4z6KLYRIsWi1vVVYkLHVFdpEDF8ZY1Kzh3sG",
//           "x-apollo-operation-name": "GetDeliveryAddresses",
//           "x-enable-server-timing": "1",
//           "x-latency-trace": "1",
//           "x-o-ccm": "server",
//           "x-o-correlation-id": "4z6KLYRIsWi1vVVYkLHVFdpEDF8ZY1Kzh3sG",
//           "x-o-gql-query": "query GetDeliveryAddresses",
//           "x-o-platform": "rweb",
//           "x-o-platform-version": "main-95-173f44",
//           "x-o-segment": "oaoh",
//           "cookie": task.billing_profile.cookieString
//         },
//         "referrer": "https://www.walmart.com/ip/Anker-PowerLine-Select-USB-C-Nylon-Braided-Lightning-6ft-Apple-MFi-Certified-iPhone-12-11-11-Pro-11-Pro-Max-X-XS-XR-XS-Max-8-8-Plus-Supports-Power-De/468270684?step=cart&ss=selectAddress&checkout=true",
//         "referrerPolicy": "strict-origin-when-cross-origin",
//         "data": "{\"query\":\"query GetDeliveryAddresses( $DeliveryAddressOptionInput:DeliveryAddressOptionInput ){deliveryAddresses(input:$DeliveryAddressOptionInput){accessPoint{...AccessPoint}id...BaseAddressResponse...RegistryAddressResponse}}fragment BasicAddress on AccountAddressBase{addressLineOne addressLineTwo city state postalCode}fragment BaseAddressResponse on AccountAddress{...BasicAddress firstName lastName phone isDefault deliveryInstructions serviceStatus capabilities allowEditOrRemove}fragment AccessPoint on AccessPointRovr{id assortmentStoreId fulfillmentType accountFulfillmentOption accountAccessType}fragment RegistryAddressResponse on AccountAddress{registry{id type}addressTitle}\",\"variables\":{\"responseGroup\":\"storeDeliverable\"}}",
//         "method": "POST",
//         "mode": "cors"
//       });
//     fs.writeFileSync(__dirname + '/../dataDumps/result6_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', res.body, function(){});
//   } catch (err) {
//     console.log('step2');
//     console.log(err.response.body);
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult6_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function(){});
//   }
// }

// async function walmartGetCreditCardInfo(task) {
//   try {
//     var res = await axios.request({
//       "url": "https://www.walmart.com/api/checkout-customer/:CID/credit-card",
//       "headers": {
//         "accept": "application/json",
//         "accept-language": "en-US,en;q=0.9",
//         "content-type": "application/json",
//         "sec-ch-ua": task.secchua,
//         'user-agent': task.billing_profile.user_agent.string,
//         "sec-fetch-dest": "empty",
//         "sec-fetch-mode": "cors",
//         "sec-fetch-site": "same-origin",
//         "cookie": task.billing_profile.cookieString
//       },
//       "referrer": "https://www.walmart.com/checkout/",
//       "referrerPolicy": "strict-origin-when-cross-origin",
//       "data": null,
//       "method": "GET",
//       "mode": "cors"
//     });
//     task.preferenceId = res.data[0].id;
//     //console.log(preferenceId);
//     task.piHash = res.data[0].piHash;
//     //console.log(piHash);
//       fs.writeFileSync(__dirname + '/../dataDumps/result7_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', res.body, function(){});
//   } catch (err) {
//     console.log(err.response.body);
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult7_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function(){});
//   }
// }


async function walmartPayment(task) {
	try {
		await changeProxy(task);

		task.PIE = {};
		var headers = [
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-language", "en-US,en;q=0.9"],
			["cache-control", "max-age=0"],
			["sec-ch-ua-mobile", "?0"],
			["sec-fetch-dest", "document"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "none"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["cookie", task.billing_profile.cookieString]
		];


		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://securedataweb.walmart.com/pie/v1/wmcom_us_vtg_pie/getkey.js?bust=${Date.now()}`,
			headers: headers,
			method: "GET"
		});
		task.PIE.L = parseInt(res.body.split("PIE.L = ")[1].split(";")[0]);
		task.PIE.E = parseInt(res.body.split("PIE.E = ")[1].split(";")[0]);
		task.PIE.K = res.body.split('PIE.K = "')[1].split('";')[0];
		task.PIE.key_id = res.body.split('PIE.key_id = "')[1].split('";')[0];
		task.PIE.phase = parseInt(res.body.split('PIE.phase = ')[1].split(';')[0]);

		task.encryptedpaymentinfo = encrypt(task.billing_profile.card_number, task.billing_profile.card_security, task.PIE.L, task.PIE.E, task.PIE.K, task.PIE.key_id, task.PIE.phase)
		//console.log(PIE)
		//console.log(task.encryptedpaymentinfo)
		try {
			var randID = randomUUID();
			headers = [
				["accept", "application/json"],
				["accept-language", "en-US,en;q=0.9"],
				["content-type", "application/json"],
				["device_profile_ref_id", randomUUID()],
				["sec-fetch-dest", "empty"],
				["sec-fetch-mode", "cors"],
				["sec-fetch-site", "same-origin"],
				["wm_mp", "true"],
				["wm_qos.correlation_id", randID],
				["x-apollo-operation-name", "PlaceOrder"],
				["x-enable-server-timing", "1"],
				["x-latency-trace", "1"],
				["x-o-ccm", "server"],
				["x-o-correlation-id", randID],
				["x-o-gql-query", "mutation PlaceOrder"],
				["x-o-platform", "rweb"],
				["x-o-platform-version", "main-95-173f44"],
				["x-o-segment", "oaoh"],
				["x-o-tp-phase", "tp5"],
				["user-agent", task.billing_profile.user_agent.string],
				["sec-ch-ua", task.secchua],
				["cookie", task.billing_profile.cookieString],
				["referer", `https://www.walmart.com/checkout/review-order?cartId=${task.cartid}`]
			]

			headers = getNewHeaders(headers);

			res = await task.client.request({
				pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
				url: 'https://www.walmart.com/orchestra/cartxo/graphql',
				headers: headers,
				body: JSON.stringify({
					"query": "mutation PlaceOrder( $placeOrderInput:PlaceOrderInput! $promosEnable:Boolean! $wplusEnabled:Boolean! ){placeOrder(input:$placeOrderInput){...ContractFragment}}fragment ContractFragment on PurchaseContract{id associateDiscountStatus addressMode tenderPlanId papEbtAllowed allowedPaymentGroupTypes cartCustomerContext @include(if:$wplusEnabled){isMembershipOptedIn isEligibleForFreeTrial paymentData{hasCreditCard}}checkoutError{code errorData{__typename...on OutOfStock{offerId}__typename...on UnavailableOffer{offerId}__typename...on ItemExpired{offerId}__typename...on ItemQuantityAdjusted{offerId requestedQuantity adjustedQuantity}}operationalErrorCode message}checkoutableWarnings{code itemIds}allocationStatus payments{id paymentType cardType lastFour isDefault cvvRequired preferenceId paymentPreferenceId paymentHandle expiryMonth expiryYear firstName lastName email amountPaid cardImage cardImageAlt isLinkedCard capOneReward{credentialId redemptionUrl redemptionRate redemptionMethod rewardPointsBalance rewardPointsSelected rewardAmountSelected}remainingBalance{displayValue value}}order{id status orderVersion mobileNumber}terms{alcoholAccepted bagFeeAccepted smsOptInAccepted marketingEmailPrefOptIn}donationDetails{charityEIN charityName amount{displayValue value}acceptDonation}lineItems{...LineItemFields}tippingDetails{suggestedAmounts{value displayValue}maxAmount{value displayValue}selectedTippingAmount{value displayValue}}customer{id firstName lastName isGuest email phone}fulfillment{deliveryDetails{deliveryInstructions deliveryOption}pickupChoices{isSelected fulfillmentType accessType accessMode accessPointId}deliveryAddress{...AddressFields}alternatePickupPerson{...PickupPersonFields}primaryPickupPerson{...PickupPersonFields}fulfillmentItemGroups{...FulfillmentItemGroupsFields}}priceDetails{subTotal{...PriceDetailRowFields}totalItemQuantity fees{...PriceDetailRowFields}taxTotal{...PriceDetailRowFields}grandTotal{...PriceDetailRowFields}belowMinimumFee{...PriceDetailRowFields}authorizationAmount{...PriceDetailRowFields}weightDebitTotal{...PriceDetailRowFields}discounts{...PriceDetailRowFields}otcDeliveryBenefit{...PriceDetailRowFields}ebtSnapMaxEligible{...PriceDetailRowFields}ebtCashMaxEligible{...PriceDetailRowFields}hasAmountUnallocated affirm{__typename message{...AffirmMessageFields}}}checkoutGiftingDetails{isCheckoutGiftingOptin isWalmartProtectionPlanPresent isAppleCarePresent isRestrictedPaymentPresent giftMessageDetails{giftingMessage recipientEmail recipientName senderName}}promotions @include(if:$promosEnable){displayValue promoId terms}serverTime showPromotions @include(if:$promosEnable) errors{code message lineItems{...LineItemFields}}}fragment LineItemFields on LineItem{id quantity quantityString quantityLabel accessibilityQuantityLabel isPreOrder fulfillmentSourcingDetails{currentSelection requestedSelection}packageQuantity priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{displayValue value}linePrice{displayValue value}preDiscountedLinePrice{displayValue value}wasPrice{displayValue value}unitPrice{displayValue value}}isSubstitutionSelected isGiftEligible expiresAt showExpirationTimer selectedVariants{name value}product{id name usItemId itemType imageInfo{thumbnailUrl}offerId orderLimit orderMinLimit weightIncrement weightUnit averageWeight salesUnitType availabilityStatus isSubstitutionEligible isAlcohol configuration hasSellerBadge sellerId sellerName sellerType annualEvent preOrder{...preOrderFragment}badges{flags{id key text}}addOnServices{serviceType groups{groupType services{selectedDisplayName offerId currentPrice{priceString}}}}}discounts{key label displayValue @include(if:$promosEnable) displayLabel @include(if:$promosEnable)}wirelessPlan{planId mobileNumber __typename postPaidPlan{...postpaidPlanDetailsFragment}}selectedAddOnServices{offerId quantity groupType}registryInfo{registryId registryType}}fragment postpaidPlanDetailsFragment on PostPaidPlan{__typename espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...postpaidPlanPriceFragment}devicePlan{__typename price{...postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...deviceDataPlanFragment}}fragment deviceDataPlanFragment on DeviceDataPlan{__typename carrierName planType expiryTime activationFee{...postpaidPlanPriceFragment}planDetails{__typename price{...postpaidPlanPriceFragment}frequency name}agreements{...agreementFragment}}fragment postpaidPlanPriceFragment on PriceDetailRow{__typename key label displayValue value strikeOutDisplayValue strikeOutValue info{__typename title message}}fragment agreementFragment on CarrierAgreement{__typename name type format value docTitle label}fragment preOrderFragment on PreOrder{streetDate streetDateDisplayable streetDateType isPreOrder preOrderMessage preOrderStreetDateMessage}fragment AddressFields on Address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}fragment PickupPersonFields on PickupPerson{id firstName lastName email}fragment PriceDetailRowFields on PriceDetailRow{__typename key label displayValue value strikeOutValue strikeOutDisplayValue info{__typename title message}}fragment AccessPointFields on AccessPoint{id name assortmentStoreId displayName timeZone address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}isTest allowBagFee bagFeeValue isExpressEligible fulfillmentOption instructions nodeAccessType}fragment ReservationFields on Reservation{id expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime endTime fulfillmentType slotMetadata slotExpiryTime available slaInMins maxItemAllowed supportedTimeZone}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone}}}fragment AffirmMessageFields on AffirmMessage{__typename description termsUrl imageUrl monthlyPayment termLength isZeroAPR}fragment FulfillmentItemGroupsFields on FulfillmentItemGroup{...on SCGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds isSpecialEvent itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate isUnscheduledDeliveryEligible shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault}}hasMadeShippingChanges slaGroups{__typename label deliveryDate warningLabel sellerGroups{__typename id name isProSeller type shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod}}}}...on AutoCareCenter{__typename defaultMode startDate endDate accBasketType collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}}",
					"variables": {
						"placeOrderInput": {
							"contractId": task.AZ_ST_PC,
							"substitutions": [],
							"acceptBagFee": null,
							"acceptAlcoholDisclosure": null,
							"acceptSMSOptInDisclosure": null,
							"marketingEmailPref": null,
							"deliveryDetails": {
								"deliveryInstructions": "",
								"deliveryOption": "LEAVE_AT_DOOR"
							},
							"mobileNumber": task.billing_profile.phone,
							"paymentCvvInfos": [{
								"preferenceId": task.preferenceId,
								"paymentType": "CREDITCARD",
								"encryptedPan": task.encryptedpaymentinfo[0] + '',
								"encryptedCvv": task.encryptedpaymentinfo[1] + '',
								"integrityCheck": task.encryptedpaymentinfo[2] + '',
								"keyId": task.PIE.key_id,
								"phase": task.PIE.phase + ''
							}],
							"paymentHandle": null,
							"acceptDonation": false,
							"emailAddress": task.billing_profile.email,
							"fulfillmentOptions": null,
							"acceptedAgreements": []
						},
						"promosEnable": true,
						"wplusEnabled": true
					}
				}),
				method: "POST"
			});
			res.body = JSON.parse(res.body)
			if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
				//LOCATION = CAPTCHA (/blocked?url=Lw==&uuid=d36828c9-5c50-11ec-ad65-657a79577056&vid=&g=b)
				console.log(res);
				if (task.captchaSolveAttempts < 5) {
					task.captchaSolveAttempts++;
					var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
					console.log(`${task.id} | ${task.sku} | captcha success: ${capRes.success}`);
					if (capRes.success) {
						task.billing_profile.cookieString = capRes.cookieString;
						return await walmartPayment(task);
					} else {
						console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
						console.log('failed to solve captcha');
						return 'failed';
					}
				} else {
					console.log('solved 10 captchas and failed')
					console.log(res.headers.headers.location[0])
					return 'failed';
				}
			} else if (typeof res.body.errors === 'undefined') {
				task.orderID = res.body.data.placeOrder.order.id;
				return 'success';
			} else {
				console.log(`${task.id} | ${task.sku} | ${res.body.errors[0].message}`)
				return res.body.errors[0].message;
			}
			//console.log(`{\"cvvInSession\":true,\"voltagePayments\":[{\"paymentType\":\"CREDITCARD\",\"preferenceId\":\"${preferenceId}\",\"encryptedCvv\":\"${encryptedpaymentinfo[1]}\",\"encryptedPan\":\"${encryptedpaymentinfo[0]}\",\"integrityCheck\":\"${encryptedpaymentinfo[2]}\",\"keyId\":\"${PIE.key_id}\",\"phase\":\"${PIE.phase}\"}]}`)
		} catch (err) {
			console.log('payment error');
			console.log(err);
			//console.log(err.response.body);
			return 'failed';
		}
	} catch (err) {
		console.log(err);
		//console.log(err.response.body);
		return 'failed';
	}

}

// async function walmartOrder(task) {
//   try {
//     var res = await axios.request({
//       "url": "https://www.walmart.com/api/checkout/v3/contract/:PCID/order",
//       "headers": {
//         "accept": "application/json, text/javascript, */*; q=0.01",
//         "accept-language": "en-US,en;q=0.9",
//         "content-type": "application/json",
//         "inkiru_precedence": "false",
//         "sec-fetch-dest": "empty",
//         "sec-fetch-mode": "cors",
//         "sec-fetch-site": "same-origin",
//         "sec-ch-ua": task.secchua,
//         'user-agent': task.billing_profile.user_agent.string,
//         "wm_cvv_in_session": "true",
//         "wm_vertical_id": "0",
//         "cookie": task.billing_profile.cookieString
//       },
//       "referrer": "https://www.walmart.com/checkout/",
//       "referrerPolicy": "strict-origin-when-cross-origin",
//       "data": `{\"cvvInSession\":true,\"voltagePayments\":[{\"paymentType\":\"CREDITCARD\",\"preferenceId\":\"${task.preferenceId}\",\"encryptedCvv\":\"${task.encryptedpaymentinfo[1]}\",\"encryptedPan\":\"${task.encryptedpaymentinfo[0]}\",\"integrityCheck\":\"${task.encryptedpaymentinfo[2]}\",\"keyId\":\"${task.PIE.key_id}\",\"phase\":\"${task.PIE.phase}\"}]}`,
//       "method": "PUT",
//       "mode": "cors"
//     });
//     fs.writeFileSync(__dirname + '/../dataDumps/result9_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', res.body, function(){});
//     //console.log(res.data)
//     return 'success';
//   } catch (err) {
//     console.log('order place error');
//     fs.writeFileSync(__dirname + '/../dataDumps/eresult9_' + task.billing_profile.email + task.sku + '_' + Date.now() + '.txt', JSON.stringify(err.response.body), function(){});
//     console.log(err.response.body);
//     return 'failed';
//   }
// }

async function wmInit(task) {
	try {
		await changeProxy(task);

		var headers = [
			["sec-ch-ua-mobile", "?0"],
			["sec-ch-ua-platform", `"Windows"`],
			["upgrade-insecure-requests", "1"],
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-user", "?1"],
			["sec-fetch-dest", "document"],
			["referer", "https://www.walmart.com/"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString]
		];

		headers = getNewHeaders(headers);

		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: "https://www.walmart.com/ip/seort/" + task.sku,
			headers: headers,
			method: "GET"
		});
		if (res.body.includes("You don't have permission to access")) {
			updateTaskStatus(task.id, "Proxy Banned");
			console.log(`${task.id} | Proxy banned in group: ${task.proxy_list.name}`);
			front_logger(`${task.id} | Proxy banned in group: ${task.proxy_list.name}`, 'error');
			return 'failed';
		}
		if (typeof res.headers.headers['location'] === 'undefined' && res.statusCode == 200) {
			return 'normal';
		} else if (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("true") != -1) {
			task.queueData = JSON.parse(decodeURIComponent(res.headers.headers['location'][0].substr(res.headers.headers['location'][0].indexOf('qpdata=') + 'qpdata='.length)));
			if (task.queueData.queued) {
				return 'queue';
			} else {
				console.log(res.headers.headers.location)
				return 'failed';
			}
		} else if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
			//LOCATION = CAPTCHA (/blocked?url=Lw==&uuid=d36828c9-5c50-11ec-ad65-657a79577056&vid=&g=b)

			console.log(res.headers.headers.location[0])
			if (task.captchaSolveAttempts < 5) {
				task.captchaSolveAttempts++;
				var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
				console.log(`${task.id} | ${task.sku} | captcha success: ${capRes.success}`);
				if (capRes.success) {
					task.billing_profile.cookieString = capRes.cookieString;
					return await wmInit(task);
				} else {
					console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
					console.log('failed to solve captcha');
					front_logger(`${task.id} | Failed to Solve Captcha`, 'warning');

					return 'failed';
				}
			} else {
				console.log('solved 10 captchas and failed')
				console.log(res.headers.headers.location[0])
				return 'failed';
			}
		} else {
			console.log('dos')
			console.log(res.body)
			return 'failed';
		}
	} catch (err) {
		console.log(err);
	}
}
async function changeProxy(task) {
	// task.client.changeProxy("http://localhost:8888")//remove
	if (task.proxy_list && task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length !== 0) {
		await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
	}
}
async function wmIssueTicket(task) {
	try {
		await changeProxy(task);

		var randID = randomUUID();
		var headers = [
			["x-o-correlation-id", randID],
			["device_profile_ref_id", randomUUID()],
			["x-latency-trace", "1"],
			["wm_mp", "true"],
			["x-o-market", "us"],
			["x-o-platform-version", "main-176-348925"],
			["x-o-segment", "oaoh"],
			["sec-ch-ua-mobile", "?0"],
			["x-o-platform", "rweb"],
			["content-type", "application/json"],
			["accept", "application/json"],
			["x-enable-server-timing", "1"],
			["wm_qos.correlation_id", randID],
			["origin", "https://www.walmart.com"],
			["sec-fetch-site", "same-site"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-dest", "empty"],
			["referer", "https://www.walmart.com/"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString]
		]

		headers = getNewHeaders(headers);

		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: task.queueData.url,
			headers: headers,
			method: "GET"
		});
	} catch (err) {
		console.log(err);
	}
	//USE SET_COOKIE (wr)
	var rescookies = res.headers.headers['set-cookie'];
	rescookies.map(cookie => {
		if (cookie.indexOf('wr=') != -1) {
			task.billing_profile.cookiesObject.push({
				name: 'wr',
				value: cookie.split('=')[1].split(';')[0]
			});
			task.billing_profile.cookieString = replaceCookieValue(task.billing_profile.cookieString, "wr", cookie.split('=')[1].split(';')[0]);
		}
	})
	return JSON.parse(res.body);
}

async function wmValidateTickets(task) {
	try {
		await changeProxy(task);

		var randID = randomUUID();
		var headers = [
			["x-o-correlation-id", randID],
			["device_profile_ref_id", randomUUID()],
			["x-latency-trace", "1"],
			["wm_mp", "true"],
			["x-o-market", "us"],
			["x-o-platform-version", "main-176-348925"],
			["x-o-segment", "oaoh"],
			["sec-ch-ua-platform", `"Windows"`],
			["sec-ch-ua-mobile", "?0"],
			["x-o-platform", "rweb"],
			["content-type", "application/json"],
			["accept", "application/json"],
			["x-enable-server-timing", "1"],
			["wm_qos.correlation_id", randID],
			["origin", "https://www.walmart.com"],
			["sec-fetch-site", "same-site"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-dest", "empty"],
			["referer", "https://www.walmart.com/"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9"],
			["user-agent", task.billing_profile.user_agent.string],
			["sec-ch-ua", task.secchua],
			["cookie", task.billing_profile.cookieString]
		]

		headers = getNewHeaders(headers);

		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://api.waiting-room.walmart.com/validateTickets`,
			headers: headers,
			method: "GET"
		});
	} catch (err) {
		console.log(err);
	}
	if (!res) {
		return wmValidateTickets(task);
	}
	return JSON.parse(res.body);
}


async function clearWMCart(task) {
	try {
		if (!task.client) {
			task.client = await createWMClient();
		}

		await changeProxy(task);

		var randID = randomUUID();
		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: 'https://www.walmart.com/orchestra/cartxo/graphql',
			headers: getNewHeaders([
				["accept", "application/json"],
				["accept-language", "en-US,en;q=0.9"],
				["content-type", "application/json"],
				["device_profile_ref_id", randomUUID()],
				["sec-fetch-dest", "empty"],
				["sec-fetch-mode", "cors"],
				["sec-fetch-site", "same-origin"],
				["wm_mp", "true"],
				["wm_page_url", `https://www.walmart.com/ip/seort/${task.sku}`],
				["wm_qos.correlation_id", randID],
				["x-apollo-operation-name", "MergeAndGetCart"],
				["x-enable-server-timing", "1"],
				["x-latency-trace", "1"],
				["x-o-ccm", "server"],
				["x-o-correlation-id", randID],
				["x-o-gql-query", "mutation MergeAndGetCart"],
				["x-o-platform", "rweb"],
				["x-o-platform-version", "main-95-173f44"],
				["x-o-segment", "oaoh"],
				["user-agent", task.billing_profile.user_agent.string],
				["sec-ch-ua", task.secchua],
				["cookie", task.billing_profile.cookieString],
				["referer", `https://www.walmart.com/ip/seort/${task.sku}`]
			]),
			method: "POST",
			body: JSON.stringify({
				"query": "mutation MergeAndGetCart( $input:MergeAndGetCartInput! $detailed:Boolean! $includePartialFulfillmentSwitching:Boolean! = false ){mergeAndGetCart(input:$input){id checkoutable customer{id isGuest}addressMode lineItems{id quantity quantityString quantityLabel createdDateTime displayAddOnServices selectedAddOnServices{offerId quantity groupType error{code upstreamErrorCode errorMsg}}isPreOrder @include(if:$detailed) bundleComponents @include(if:$detailed){offerId quantity}selectedVariants @include(if:$detailed){name value}registryId registryInfo{registryId registryType}fulfillmentPreference priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...merge_lineItemPriceInfoFragment}wasPrice{...merge_lineItemPriceInfoFragment}unitPrice{...merge_lineItemPriceInfoFragment}linePrice{...merge_lineItemPriceInfoFragment}}product{itemType offerId isAlcohol name @include(if:$detailed) sellerType usItemId addOnServices{serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData}}}imageInfo @include(if:$detailed){thumbnailUrl}sellerId @include(if:$detailed) sellerName @include(if:$detailed) hasSellerBadge @include(if:$detailed) orderLimit @include(if:$detailed) orderMinLimit @include(if:$detailed) weightUnit @include(if:$detailed) weightIncrement @include(if:$detailed) salesUnit salesUnitType fulfillmentType @include(if:$detailed) fulfillmentSpeed @include(if:$detailed) fulfillmentTitle @include(if:$detailed) classType @include(if:$detailed) rhPath @include(if:$detailed) availabilityStatus @include(if:$detailed) brand @include(if:$detailed) category @include(if:$detailed){categoryPath}departmentName @include(if:$detailed) configuration @include(if:$detailed) snapEligible @include(if:$detailed) preOrder @include(if:$detailed){isPreOrder}}wirelessPlan @include(if:$detailed){planId mobileNumber postPaidPlan{...merge_postpaidPlanDetailsFragment}}fulfillmentSourcingDetails @include(if:$detailed){currentSelection requestedSelection fulfillmentBadge}}fulfillment{intent accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}storeId displayStoreSnackBarMessage homepageBookslotDetails{title subTitle expiryText expiryTime slotExpiryText}deliveryAddress{addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups @include(if:$detailed){...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod @include(if:$detailed)}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability @include(if:$detailed){isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}}priceDetails{subTotal{value displayValue label @include(if:$detailed) key @include(if:$detailed) strikeOutDisplayValue @include(if:$detailed) strikeOutValue @include(if:$detailed)}fees @include(if:$detailed){...merge_priceTotalFields}taxTotal @include(if:$detailed){...merge_priceTotalFields}grandTotal @include(if:$detailed){...merge_priceTotalFields}belowMinimumFee @include(if:$detailed){...merge_priceTotalFields}minimumThreshold @include(if:$detailed){value displayValue}ebtSnapMaxEligible @include(if:$detailed){displayValue value}}affirm @include(if:$detailed){isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}migrationLineItems @include(if:$detailed){quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}checkoutableErrors{code shouldDisableCheckout itemIds}checkoutableWarnings @include(if:$detailed){code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}}fragment merge_lineItemPriceInfoFragment on Price{displayValue value}fragment merge_postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...merge_postpaidPlanPriceFragment}devicePlan{price{...merge_postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...merge_deviceDataPlanFragment}}fragment merge_deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...merge_postpaidPlanPriceFragment}planDetails{price{...merge_postpaidPlanPriceFragment}frequency name}agreements{...merge_agreementFragment}}fragment merge_postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment merge_agreementFragment on CarrierAgreement{name type format value docTitle label}fragment merge_priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment merge_accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment merge_reservationFragment on Reservation{expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}",
				"variables": {
					"input": {
						"cartId": null,
						"strategy": "MERGE"
					},
					"detailed": false
				}
			})
		})
		if (res.statusCode != 200)
			return;
		var body = JSON.parse(res.body);
		var cartid = body.data.mergeAndGetCart.id;
		for (let item of body.data.mergeAndGetCart.lineItems) {
			randID = randomUUID();

			res = await task.client.request({
				pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
				url: `https://www.walmart.com/orchestra/home/graphql`,
				body: JSON.stringify({
					"query": "mutation updateItems( $input:UpdateItemsInput! $detailed:Boolean! = false $includePartialFulfillmentSwitching:Boolean! = false $enableAEBadge:Boolean! = false $includeQueueing:Boolean! = false $includeExpressSla:Boolean! = false ){updateItems(input:$input){id checkoutable customer @include(if:$detailed){id isGuest}cartGiftingDetails{isGiftOrder hasGiftEligibleItem isAddOnServiceAdjustmentNeeded isWalmartProtectionPlanPresent isAppleCarePresent}addressMode migrationLineItems @include(if:$detailed){quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}lineItems{id quantity quantityString quantityLabel isGiftEligible createdDateTime displayAddOnServices isWplusEarlyAccess isEventActive eventType discounts{key displayValue displayLabel value terms subType}selectedAddOnServices{offerId quantity groupType isGiftEligible error{code upstreamErrorCode errorMsg}}isPreOrder @include(if:$detailed) bundleComponents{offerId quantity product @include(if:$detailed){name usItemId imageInfo{thumbnailUrl}}}registryId registryInfo{registryId registryType}fulfillmentPreference selectedVariants @include(if:$detailed){name value}priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...merge_lineItemPriceInfoFragment}wasPrice{...merge_lineItemPriceInfoFragment}unitPrice{...merge_lineItemPriceInfoFragment}linePrice{...merge_lineItemPriceInfoFragment}}product{name @include(if:$detailed) usItemId addOnServices @include(if:$detailed){serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData giftEligible}}}imageInfo @include(if:$detailed){thumbnailUrl}itemType offerId sellerId @include(if:$detailed) sellerName @include(if:$detailed) hasSellerBadge @include(if:$detailed) orderLimit orderMinLimit weightUnit @include(if:$detailed) weightIncrement @include(if:$detailed) salesUnit salesUnitType sellerType @include(if:$detailed) isAlcohol @include(if:$detailed) fulfillmentType @include(if:$detailed) fulfillmentSpeed @include(if:$detailed) fulfillmentTitle @include(if:$detailed) classType @include(if:$detailed) rhPath @include(if:$detailed) availabilityStatus @include(if:$detailed) brand @include(if:$detailed) category @include(if:$detailed){categoryPath}departmentName @include(if:$detailed) configuration @include(if:$detailed) snapEligible @include(if:$detailed) preOrder @include(if:$detailed){isPreOrder}badges @include(if:$enableAEBadge){...BadgesFragment}}wirelessPlan @include(if:$detailed){planId mobileNumber postPaidPlan{...merge_postpaidPlanDetailsFragment}}fulfillmentSourcingDetails @include(if:$detailed){currentSelection requestedSelection fulfillmentBadge}expiresAt @include(if:$includeQueueing) showExpirationTimer @include(if:$includeQueueing)}fulfillment{intent @include(if:$detailed) accessPoint @include(if:$detailed){...merge_accessPointFragment}reservation @include(if:$detailed){...merge_reservationFragment}storeId @include(if:$detailed) displayStoreSnackBarMessage homepageBookslotDetails @include(if:$detailed){title subTitle expiryText expiryTime slotExpiryText}deliveryAddress @include(if:$detailed){addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups @include(if:$detailed){...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod @include(if:$detailed)}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}isSpecialEvent @include(if:$enableAEBadge)}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability @include(if:$detailed){isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}}priceDetails{subTotal{value displayValue label @include(if:$detailed) key @include(if:$detailed) strikeOutDisplayValue @include(if:$detailed) strikeOutValue @include(if:$detailed)}fees @include(if:$detailed){...merge_priceTotalFields}taxTotal @include(if:$detailed){...merge_priceTotalFields}grandTotal @include(if:$detailed){...merge_priceTotalFields}belowMinimumFee @include(if:$detailed){...merge_priceTotalFields}minimumThreshold @include(if:$detailed){value displayValue}ebtSnapMaxEligible @include(if:$detailed){displayValue value}balanceToMinimumThreshold @include(if:$detailed){value displayValue}}affirm @include(if:$detailed){isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}checkoutableErrors @include(if:$detailed){code shouldDisableCheckout itemIds}checkoutableWarnings @include(if:$detailed){code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}}fragment merge_postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...merge_postpaidPlanPriceFragment}devicePlan{price{...merge_postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...merge_deviceDataPlanFragment}}fragment merge_deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...merge_postpaidPlanPriceFragment}planDetails{price{...merge_postpaidPlanPriceFragment}frequency name}agreements{...merge_agreementFragment}}fragment merge_postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment merge_agreementFragment on CarrierAgreement{name type format value docTitle label}fragment merge_priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment merge_lineItemPriceInfoFragment on Price{displayValue value}fragment merge_accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment merge_reservationFragment on Reservation{expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available sla @include(if:$includeExpressSla){value displayValue}slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember isPaidMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}fragment BadgesFragment on UnifiedBadge{flags{__typename...on BaseBadge{id text key query}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought criteria{name value}}}labels{__typename...on BaseBadge{id text key}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought}}tags{__typename...on BaseBadge{id text key}}}",
					"variables": {
						"input": {
							"cartId": cartid,
							"items": [{
								"offerId": item.product.offerId,
								"quantity": 0,
								"additionalInfo": {
									"addOnServices": []
								}
							}]
						},
						"detailed": false,
						"includePartialFulfillmentSwitching": true,
						"enableAEBadge": true,
						"includeQueueing": true,
						"includeExpressSla": true
					}
				}),
				headers: getNewHeaders([
					["accept", "application/json"],
					["accept-language", "en-US,en;q=0.9"],
					["content-type", "application/json"],
					["device_profile_ref_id", randomUUID()],
					["sec-fetch-dest", "empty"],
					["sec-fetch-mode", "cors"],
					["sec-fetch-site", "same-origin"],
					["wm_mp", "true"],
					["wm_page_url", `https://www.walmart.com/ip/~/${task.sku}`],
					["wm_qos.correlation_id", randID],
					["x-apollo-operation-name", "updateItems"],
					["x-enable-server-timing", "1"],
					["x-latency-trace", "1"],
					["x-o-ccm", "server"],
					["x-o-correlation-id", randID],
					["x-o-gql-query", "mutation updateItems"],
					["x-o-platform", "rweb"],
					["x-o-platform-version", "main-95-173f44"],
					["x-o-segment", "oaoh"],
					["user-agent", task.billing_profile.user_agent.string],
					["sec-ch-ua", task.secchua],
					["cookie", task.billing_profile.cookieString]
				]),
				method: "POST"
			});
		}
	} catch (error) {
		console.log(error);
	}
}

async function buyNowWM(task) {
	try {
		if (!task.client)
			task.client = await createWMClient();
		await changeProxy(task);

		let randID = randomUUID();

		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.walmart.com/orchestra/home/graphql`,
			body: JSON.stringify({
				query: 'mutation CreateBuyNowContract( $buyNowContractInput:BuyNowContractInput! $promosEnable:Boolean! $enableFulfillmentLabels:Boolean! = false $wplusEnabled:Boolean! $isACCEnabled:Boolean! ){createBuyNowContract(input:$buyNowContractInput){...ContractFragment}}fragment ContractFragment on PurchaseContract{id associateDiscountStatus addressMode tenderPlanId papEbtAllowed allowedPaymentGroupTypes cartCustomerContext{membershipData{isActiveMember status isActiveMember}}cartCustomerContext @include(if:$wplusEnabled){isMembershipOptedIn isEligibleForFreeTrial paymentData{hasCreditCard hasPaymentCardOnFile}membershipData{isPaidMember}}cartCustomerContext @skip(if:$wplusEnabled){paymentData{hasPaymentCardOnFile}membershipData{isPaidMember}}checkoutError{code errorData{__typename...on OutOfStock{offerId}__typename...on UnavailableOffer{offerId}__typename...on ItemExpired{offerId}__typename...on ItemQuantityAdjusted{offerId requestedQuantity adjustedQuantity}__typename...on AppointmentExpired{offerId}}operationalErrorCode message}checkoutableWarnings{code itemIds}allocationStatus payments{id paymentType cardType lastFour isDefault cvvRequired preferenceId paymentPreferenceId paymentHandle expiryMonth expiryYear firstName lastName email amountPaid cardImage cardImageAlt isLinkedCard capOneReward{credentialId redemptionUrl redemptionRate redemptionMethod rewardPointsBalance rewardPointsSelected rewardAmountSelected}remainingBalance{displayValue value}}order{id status orderVersion mobileNumber}terms{alcoholAccepted bagFeeAccepted smsOptInAccepted marketingEmailPrefOptIn}donationDetails{charityEIN charityName amount{displayValue value}acceptDonation}lineItems{...LineItemFields}tippingDetails{suggestedAmounts{value displayValue}maxAmount{value displayValue}selectedTippingAmount{value displayValue}}customer{id firstName lastName isGuest email phone}fulfillment{deliveryDetails{deliveryInstructions deliveryOption}pickupChoices{isSelected fulfillmentType cartFulfillmentType accessType accessMode accessPointId}deliveryAddress{...AddressFields}alternatePickupPerson{...PickupPersonFields}primaryPickupPerson{...PickupPersonFields}fulfillmentItemGroups{...FulfillmentItemGroupsFields}}priceDetails{subTotal{...PriceDetailRowFields}totalItemQuantity fees{...PriceDetailRowFields}taxTotal{...PriceDetailRowFields}grandTotal{...PriceDetailRowFields}belowMinimumFee{...PriceDetailRowFields}authorizationAmount{...PriceDetailRowFields}weightDebitTotal{...PriceDetailRowFields}discounts{...PriceDetailRowFields}otcDeliveryBenefit{...PriceDetailRowFields}ebtSnapMaxEligible{...PriceDetailRowFields}ebtCashMaxEligible{...PriceDetailRowFields}hasAmountUnallocated hadMinThresholdFeeDuringPCCreation affirm{__typename message{...AffirmMessageFields}}}checkoutGiftingDetails{isCheckoutGiftingOptin isWalmartProtectionPlanPresent isAppleCarePresent isRestrictedPaymentPresent giftMessageDetails{giftingMessage recipientEmail recipientName senderName}}promotions @include(if:$promosEnable){displayValue promoId terms}serverTime showPromotions @include(if:$promosEnable) errors{code message lineItems{...LineItemFields}}}fragment LineItemFields on LineItem{id quantity quantityString quantityLabel accessibilityQuantityLabel isWplusEarlyAccess isEventActive eventType fulfillmentSourcingDetails{currentSelection requestedSelection}packageQuantity priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{displayValue value}linePrice{displayValue value}preDiscountedLinePrice{displayValue value}wasPrice{displayValue value}unitPrice{displayValue value}}isSubstitutionSelected isGiftEligible expiresAt showExpirationTimer selectedVariants{name value}product{...ProductFields}discounts{key label value @include(if:$promosEnable) terms subType displayValue @include(if:$promosEnable) displayLabel}wirelessPlan{planId mobileNumber __typename postPaidPlan{...postpaidPlanDetailsFragment}}selectedAddOnServices{offerId quantity groupType}registryInfo{registryId registryType}}fragment postpaidPlanDetailsFragment on PostPaidPlan{__typename espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...postpaidPlanPriceFragment}devicePlan{__typename price{...postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...deviceDataPlanFragment}}fragment deviceDataPlanFragment on DeviceDataPlan{__typename carrierName planType expiryTime activationFee{...postpaidPlanPriceFragment}planDetails{__typename price{...postpaidPlanPriceFragment}frequency name}agreements{...agreementFragment}}fragment postpaidPlanPriceFragment on PriceDetailRow{__typename key label displayValue value strikeOutDisplayValue strikeOutValue info{__typename title message}}fragment agreementFragment on CarrierAgreement{__typename name type format value docTitle label}fragment preOrderFragment on PreOrder{streetDate isPreOrder}fragment AddressFields on Address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}fragment PickupPersonFields on PickupPerson{id firstName lastName email}fragment PriceDetailRowFields on PriceDetailRow{__typename key label displayValue value strikeOutValue strikeOutDisplayValue additionalInfo info{__typename title message}}fragment AccessPointFields on AccessPoint{id name assortmentStoreId displayName timeZone address{id addressLineOne addressLineTwo city state postalCode firstName lastName phone}isTest allowBagFee bagFeeValue isExpressEligible fulfillmentOption instructions nodeAccessType}fragment ReservationFields on Reservation{id expiryTime isUnscheduled expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone isPopular}...on DynamicExpressSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime endTime fulfillmentType slotMetadata slotExpiryTime available slaInMins sla{value displayValue}maxItemAllowed supportedTimeZone}...on UnscheduledSlot{price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{displayValue}expressFee{displayValue}baseFee{displayValue}memberBaseFee{displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata slotExpiryTime endTime available supportedTimeZone}}}fragment AffirmMessageFields on AffirmMessage{__typename description termsUrl imageUrl monthlyPayment termLength isZeroAPR}fragment FulfillmentItemGroupsFields on FulfillmentItemGroup{...on SCGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds isSpecialEvent startDate endDate itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on MPGroup{__typename defaultMode collapsedItemIds startDate endDate itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}}...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate isUnscheduledDeliveryEligible shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault}}hasMadeShippingChanges slaGroups{__typename label deliveryDate warningLabel sellerGroups{__typename id name isProSeller type shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod}}}}...on AutoCareCenter{__typename defaultMode startDate endDate accBasketType collapsedItemIds itemGroups{__typename label itemIds}accessPoint{...AccessPointFields}reservation{...ReservationFields}accFulfillmentGroups @include(if:$isACCEnabled){...ACCFulfillmentItemGroupFields}}}fragment ACCFulfillmentItemGroupFields on ACCFulfillmentGroup{collapsedItemIds itemGroupType reservation{...ReservationFields}itemGroups{__typename label itemIds}}fragment ProductFields on Product{id name usItemId itemType imageInfo{thumbnailUrl}category{categoryPath categoryPathId}fulfillmentLabel @include(if:$enableFulfillmentLabels){checkStoreAvailability wPlusFulfillmentText message shippingText fulfillmentText locationText fulfillmentMethod addressEligibility fulfillmentType postalCode}offerId orderLimit orderMinLimit weightIncrement weightUnit averageWeight salesUnitType availabilityStatus isSubstitutionEligible isAlcohol configuration hasSellerBadge sellerId sellerName sellerType annualEvent preOrder{...preOrderFragment}badges{flags{__typename id key text}}addOnServices{serviceType groups{groupType services{selectedDisplayName offerId currentPrice{priceString}}}}}',
				variables: {
					buyNowContractInput: {
						items: [{
							offerId: task.offerID,
							quantity: task.item_quantity
						}]
					},
					promosEnable: true,
					wplusEnabled: true,
					isACCEnabled: false,
					enableFulfillmentLabels: true
				}
			}),
			headers: getNewHeaders([
				["accept", "application/json"],
				["accept-language", "en-US,en;q=0.9"],
				["content-type", "application/json"],
				["device_profile_ref_id", randomUUID()],
				["sec-fetch-dest", "empty"],
				["sec-fetch-mode", "cors"],
				["sec-fetch-site", "same-origin"],
				["wm_mp", "true"],
				["wm_page_url", `https://www.walmart.com/ip/~/${task.sku}`],
				["wm_qos.correlation_id", randID],
				["x-apollo-operation-name", "CreateBuyNowContract"],
				["x-enable-server-timing", "1"],
				["x-latency-trace", "1"],
				["x-o-ccm", "server"],
				["x-o-correlation-id", randID],
				["x-o-gql-query", "mutation CreateBuyNowContract"],
				["x-o-platform", "rweb"],
				["x-o-platform-version", "main-95-173f44"],
				["x-o-segment", "oaoh"],
				["user-agent", task.billing_profile.user_agent.string],
				["sec-ch-ua", task.secchua],
				["cookie", task.billing_profile.cookieString],
				["referer", 'https://www.walmart.com/ip/seort/' + task.sku]
			]),
			method: "POST"
		});
		try {
			res.body = JSON.parse(res.body)
		} catch (error) {
			console.log('Proxy Banned')
			return {
				status: 'failed'
			}
		}
		if (typeof res.body.redirectUrl !== "undefined" || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf("blocked") != -1)) {
			if (task.captchaSolveAttempts < 5) {
				task.captchaSolveAttempts++;
				var capRes = await getNewPX3(task, task.billing_profile.cookieString, 'hold');
				console.log(`${task.id} | ${task.sku} | captcha success: ${capRes.success}`);
				if (capRes.success) {
					task.billing_profile.cookieString = capRes.cookieString;
					return await buyNowWM(task);
				} else {
					console.log(`${task.id} | ${task.sku} | captcha failed: ${capRes.err}`);
					console.log('failed to solve captcha');
					return 'failed';
				}
			} else {
				console.log('solved 10 captchas and failed')
				console.log(res.headers.headers.location[0])
				return 'failed';
			}
		} else if (typeof res.body.errors == 'undefined') {
			task.contractID = res.body.data.createBuyNowContract.id;
			var rescookies = res.headers.headers['set-cookie'];
			rescookies.map(cookie => {
				if (cookie.indexOf('AZ_ST_PC=') != -1 && cookie.indexOf('hasCRT=') == -1) {
					task.billing_profile.cookiesObject.push({
						name: 'AZ_ST_PC',
						value: cookie.split('=')[1].split(';')[0]
					});
					task.AZ_ST_PC = cookie.split('=')[1].split('%')[0];
					task.billing_profile.cookieString = replaceCookieValue(task.billing_profile.cookieString, "AZ_ST_PC", cookie.split('=')[1]);
				}
			})
			task.preferenceId = res.body.data.createBuyNowContract.payments[0].preferenceId;
			task.purchaseTotal = res.body.data.createBuyNowContract.priceDetails.grandTotal.displayValue.substr(1);
			task.checkout_type = "buynow";
			sendWalmartCartedWebhook(task.settings.discord_webhook, task)
			storeCarted(task);
			return {
				status: 'success'
			};
		} else {
			console.log(`${task.id} | ${task.sku} | ${res.body.errors[0].message}`)
			return {
				status: 'failed',
				err: res.body.errors[0].message
			};
		}
	} catch (error) {
		console.log(error);
		return {
			status: 'failed'
		}
	}
}

// async function solveWMCaptcha(task, websiteURL){
//   try{
//     var response = await axios.request({
//         "url": `${process.env.NOVA_API_BASE_URL || "http://127.0.0.1:3000"}/api/solvepx`,
//         "data": `data=${encodeURIComponent(JSON.stringify({
//             websiteURL: websiteURL,
//             cookies: task.billing_profile.cookieString,
//             userAgent: task.billing_profile.user_agent.string
//         }))}`,
//         "method": "POST",
//         "headers": {
//           "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
//           "authorization": "novabot",
//           "accept-language": "en-US,en;q=0.9,la;q=0.8",
//           "cache-control": "max-age=0",
//           "content-type": "application/x-www-form-urlencoded",
//           "sec-ch-ua": "\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"90\", \"Google Chrome\";v=\"90\"",
//           "sec-ch-ua-mobile": "?0",
//           "sec-fetch-dest": "document",
//           "sec-fetch-mode": "navigate",
//           "sec-fetch-site": "same-origin",
//           "sec-fetch-user": "?1",
//           "upgrade-insecure-requests": "1"
//       }
//     })
//     return response.data;
//   }catch(err){
//     console.log(err);
//   }
// }
