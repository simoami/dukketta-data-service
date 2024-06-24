// implementation of the operations in the openapi specification
import Stripe from 'stripe'
import { injectable } from 'inversify'
import config from 'config'
import { Errors } from '@lib/errors'
import { IConfigStripe } from '@typings/config'
import { IPaymentService } from './IPaymentService'

@injectable()
export class PaymentService implements IPaymentService {
  private stripe?: Stripe
  public getStripeConfig = () => config.get<IConfigStripe>('services.stripe')
  public getStripe = () => {
    if (!this.stripe) {
      const config = this.getStripeConfig()
      this.stripe = new Stripe(config.secretKey, {
        apiVersion: '2020-08-27',
        typescript: true,
      })
    }
    return this.stripe
  }
  /**
   * Construct a Stripe webhook event
   * @param body - Raw request.body
   * @param signature - Received signature in header
   */
  public constructWebhookEvent = (body: string | Buffer, signature: string) => {
    const config = this.getStripeConfig()
    return this.getStripe().webhooks.constructEvent(body, signature, config.webhookSecret)
  }

  private cleanStripeResponse = (response: Stripe.ApiList<any>) => {
    const newResponse = { ...response } as any
    newResponse.hasMore = response.has_more
    if (newResponse.hasMore) {
      newResponse.next = response.data[response.data.length - 1].id
    }
    delete newResponse.has_more
    delete newResponse.object
    delete newResponse.url
    return newResponse
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getCustomer = async (id: string) => {
    return await this.getStripe().customers.retrieve(id)
  }

  /**
   * Get the details of a customer
   */
  public createCustomer = async (
    organizationId: number,
    customer: Stripe.CustomerCreateParams,
    updateOrganization: (id: number, organization: any) => Promise<any>,
  ) => {
    const created = await this.getStripe().customers.create({
      ...customer,
      metadata: { organizationId },
    })
    await updateOrganization(organizationId, { stripeCustomerId: created.id })
    return { success: true, message: 'billing-subscription-created' }
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public deleteCustomer = async (id: string) => {
    await this.getStripe().customers.del(id)
    return { success: true, message: 'billing-customer-deleted' }
  }

  /**
   * Update the details of a customer
   */
  public updateCustomer = async (id: string, customer: Stripe.CustomerUpdateParams) => {
    await this.getStripe().customers.update(id, customer)
    return { success: true, message: 'billing-customer-updated' }
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getInvoices = async (
    id: string,
    {
      start,
      billing,
      itemsPerPage,
      subscription,
    }: {
      start?: string
      billing?: Stripe.InvoiceListParams.CollectionMethod
      itemsPerPage?: number
      subscription?: string
    },
  ) => {
    return this.cleanStripeResponse(
      await this.getStripe().invoices.list(
        {
          customer: id,
          starting_after: start !== '0' ? start : undefined,
          collection_method: billing,
          limit: itemsPerPage,
          subscription,
        },
        undefined,
      ),
    )
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getInvoice = async (id: string, invoiceId: string) => {
    const invoice = await this.getStripe().invoices.retrieve(invoiceId)
    if (invoice.customer !== id) throw Errors.INVOICE_NOT_FOUND
    return invoice
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getSubscriptions = async (
    id: string,
    {
      start,
      billing,
      itemsPerPage,
      plan,
      status,
    }: {
      start?: string
      billing?: Stripe.Subscription.CollectionMethod
      itemsPerPage?: number
      plan?: string
      status?: Stripe.Subscription.Status
    },
  ) => {
    return this.cleanStripeResponse(
      await this.getStripe().subscriptions.list({
        customer: id,
        starting_after: start !== '0' ? start : undefined,
        collection_method: billing,
        limit: itemsPerPage,
        plan,
        status,
      }),
    )
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getSubscription = async (id: string, subscriptionId: string) => {
    const subscription = await this.getStripe().subscriptions.retrieve(subscriptionId)
    if (subscription.customer !== id) throw Errors.SUBSCRIPTION_NOT_FOUND
    return subscription
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public updateSubscription = async (
    id: string,
    subscriptionId: string,
    data: Stripe.SubscriptionUpdateParams,
  ) => {
    await this.getSubscription(id, subscriptionId)
    await this.getStripe().subscriptions.update(subscriptionId, data)
    return { success: true, message: 'billing-subscription-updated' }
  }

  /**
   * Create a new subscription
   * @param id - External customer ID
   */
  public createSubscription = async (
    id: string,
    {
      tax_rate_id,
      plan,
      billing,
      number_of_seats,
    }: {
      tax_rate_id?: string
      plan: string
      billing?: Stripe.Subscription.CollectionMethod
      number_of_seats?: number
    },
  ) => {
    const config = this.getStripeConfig()
    await this.getStripe().subscriptions.create({
      customer: id,
      default_tax_rates: [tax_rate_id || config.defaultTaxRateId],
      trial_from_plan: true,
      items: [{ plan, quantity: number_of_seats }],
      collection_method: billing,
    })
    return { success: true, message: 'billing-subscription-created' }
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getProductPricing = async () => {
    const stripeConfig = config.get<IConfigStripe>('services.stripe')
    const plans = await this.getStripe().plans.list({ product: stripeConfig.productId })
    // If you have a custom plan for a client, don't show that
    plans.data = plans.data.filter(
      plan => !(plan.nickname || '').toLowerCase().startsWith('custom plan'),
    )
    return plans
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getSources = async (
    id: string,
    {
      start,
      itemsPerPage,
    }: {
      start?: string
      itemsPerPage?: number
    },
  ) => {
    return this.cleanStripeResponse(
      await this.getStripe().customers.listSources(id, {
        object: 'card',
        starting_after: start !== '0' ? start : undefined,
        limit: itemsPerPage,
      }),
    )
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public getSource = async (id: string, sourceId: string) => {
    return await this.getStripe().customers.retrieveSource(id, sourceId)
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public deleteSource = async (id: string, sourceId: string) => {
    await this.getStripe().customers.deleteSource(id, sourceId)
    return { success: true, message: 'billing-source-deleted' }
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public createSource = async (id: string, source: any) => {
    await this.getStripe().customers.createSource(id, { source })
    return { success: true, message: 'billing-source-created' }
  }

  /**
   * Get the details of a customer
   * @param id - External customer ID
   */
  public updateSource = async (id: string, cardId: string, data: any) => {
    await this.getStripe().customers.updateSource(id, cardId, data)
    return { success: true, message: 'billing-source-updated' }
  }

  /**
   * Get all coupons
   */
  public getCoupons = async ({
    start,
    itemsPerPage,
  }: {
    start?: string
    itemsPerPage?: number
  }) => {
    return this.cleanStripeResponse(
      await this.getStripe().coupons.list({
        starting_after: start !== '0' ? start : undefined,
        limit: itemsPerPage,
      }),
    )
  }

  /**
   * Get a coupon
   * @param couponId - Coupon ID
   */
  public getCoupon = async (couponId: string) => {
    return await this.getStripe().coupons.retrieve(couponId)
  }

  /**
   * Create a new coupon
   * @param data - Coupon params
   */
  public createCoupon = async (data: Stripe.CouponCreateParams) => {
    return await this.getStripe().coupons.create(data)
  }

  /**
   * Update a coupon
   * @param couponId - Coupon ID
   * @param data - New data for coupon
   */
  public updateCoupon = async (couponId: string, data: Stripe.CouponUpdateParams) => {
    return await this.getStripe().coupons.update(couponId, data)
  }

  /**
   * Delete a coupon
   * @param couponId - Coupon ID
   */
  public deleteCoupon = async (couponId: string) => {
    return await this.getStripe().coupons.del(couponId)
  }

  /**
   * Get a list of balance transactions on a customer
   * @param id - Customer ID
   */
  public getCustomBalanceTransactions = async (
    id: string,
    {
      start,
      itemsPerPage,
    }: {
      start?: string
      itemsPerPage?: number
    },
  ) => {
    return await this.getStripe().customers.listBalanceTransactions(id, {
      starting_after: start !== '0' ? start : undefined,
      limit: itemsPerPage,
    })
  }

  /**
   * Get a list of balance transactions on a customer
   * @param id - Customer ID
   * @param transactionId - Transaction ID
   */
  public getCustomBalanceTransaction = async (id: string, transactionId: string) => {
    return await this.getStripe().customers.retrieveBalanceTransaction(id, transactionId)
  }

  /**
   * Create a customer balance transaction
   * @param id - Customer ID
   * @param transactionId - Transaction ID
   */
  public createCustomerBalanceTransaction = async (
    id: string,
    {
      amount,
      currency,
      description,
      metadata,
    }: { amount: number; currency: string; description?: string; metadata?: any },
  ) => {
    return await this.getStripe().customers.createBalanceTransaction(id, {
      amount,
      currency,
      description,
      metadata,
    })
  }

  /**
   * Update a customer balance transaction
   * @param id - Customer ID
   * @param transactionId - Transaction ID
   */
  public updateCustomerBalanceTransaction = async (
    id: string,
    transactionId: string,
    {
      description,
      metadata,
    }: { amount: number; currency: string; description?: string; metadata?: any },
  ) => {
    return await this.getStripe().customers.updateBalanceTransaction(id, transactionId, {
      description,
      metadata,
    })
  }

  /**
   * Get a list of all events
   */
  public getEvents = async ({
    types,
    start,
    itemsPerPage,
  }: {
    types: string[]
    start?: string
    itemsPerPage?: number
  }) => {
    return this.cleanStripeResponse(
      await this.getStripe().events.list({
        types,
        starting_after: start !== '0' ? start : undefined,
        limit: itemsPerPage,
      }),
    )
  }

  public getSession = async (id: string) => this.getStripe().checkout.sessions.retrieve(id)

  public createSubscriptionWithSession = async (
    plan: string,
    { success_url, cancel_url }: { success_url: string; cancel_url: string },
  ) => {
    return this.getStripe().checkout.sessions.create({
      payment_method_types: process.env.STRIPE_PAYMENT_METHODS
        ? JSON.parse(process.env.STRIPE_PAYMENT_METHODS)
        : ['card', 'ideal'],
      subscription_data: {
        items: [{ plan: plan }],
      },
      success_url,
      cancel_url,
    })
  }

  public createSubscriptionForCustomerWithSession = async (
    id: string,
    plan: string,
    {
      success_url,
      cancel_url,
      email,
      default_tax_rates,
      coupon,
    }: {
      success_url: string
      cancel_url: string
      email?: string
      default_tax_rates?: string[]
      coupon?: string
    },
  ) => {
    return this.getStripe().checkout.sessions.create({
      customer: id,
      payment_method_types: process.env.STRIPE_PAYMENT_METHODS
        ? JSON.parse(process.env.STRIPE_PAYMENT_METHODS)
        : ['card', 'ideal'],
      subscription_data: {
        trial_from_plan: true,
        items: [{ plan: plan }],
        default_tax_rates,
        coupon,
      },
      customer_email: email,
      success_url,
      cancel_url,
    })
  }

  public createPaymentDetailsSession = async (
    id: string,
    subscription_id: string,
    { success_url, cancel_url }: { success_url: string; cancel_url: string },
  ) => {
    return this.getStripe().checkout.sessions.create({
      payment_method_types: process.env.STRIPE_PAYMENT_METHODS
        ? JSON.parse(process.env.STRIPE_PAYMENT_METHODS)
        : ['card', 'ideal'],
      mode: 'setup',
      setup_intent_data: {
        metadata: {
          customer_id: id,
          subscription_id: subscription_id,
        },
      },
      success_url,
      cancel_url,
    })
  }
}
