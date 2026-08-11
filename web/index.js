// @ts-check
import { join } from 'path';
import { readFileSync } from 'fs';
import express from 'express';
import serveStatic from 'serve-static';

import shopify from './shopify.js';
import productCreator from './product-creator.js';
import GDPRWebhookHandlers from './gdpr.js';

const CREATE_CODE_MUTATION = `
  mutation CreateCodeDiscount($discount: DiscountCodeAppInput!) {
    discountCreate: discountCodeAppCreate(codeAppDiscount: $discount) {
      userErrors {
        code,
        message,
        field
      }
    }
  }
`;

const CREATE_AUTOMATIC_MUTATION = `
  mutation CreateAutomaticDiscount($discount: DiscountAutomaticAppInput!) {
    discountCreate: discountAutomaticAppCreate(automaticAppDiscount: $discount) {
      userErrors {
        code,
        message,
        field
      }
    }
  }
`;

const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT || '3000', 10);

const STATIC_PATH =
  process.env.NODE_ENV === 'production' ? `${process.cwd()}/frontend/dist` : `${process.cwd()}/frontend/`;

const app = express();

// Set up Shopify authentication and webhook handling
app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(shopify.config.auth.callbackPath, shopify.auth.callback(), shopify.redirectToShopifyOrAppRoot());
app.post(shopify.config.webhooks.path, shopify.processWebhooks({ webhookHandlers: GDPRWebhookHandlers }));

// If you are adding routes outside of the /api path, remember to
// also add a proxy rule for them in web/frontend/vite.config.js

app.use('/api/*', shopify.validateAuthenticatedSession());

app.use(express.json());

// general function to run any mutation ---
const runDiscountMutation = async (req, res, mutation) => {
  const session = res.locals.shopify.session;

  const client = new shopify.api.clients.Graphql(session);

  const data = await client.query({
    data: {
      query: mutation,
      variables: req.body,
    },
  });

  res.send(data.body);
};

// <custom endpoints> ---
app.post('/api/discounts/code', async (req, res) => {
  await runDiscountMutation(req, res, CREATE_CODE_MUTATION);
});

app.post('/api/discounts/automatic', async (req, res) => {
  await runDiscountMutation(req, res, CREATE_AUTOMATIC_MUTATION);
});

// get price rules with input
app.get('/api/price-rule/list', async (req, res) => {
  if (!req?.body.title) {
    return res.status(400).json({ message: 'field is required' });
  }

  let status = 200;
  let error = null;

  try {
    const session = res.locals.shopify.session;
    const client = new shopify.api.clients.Graphql({ session });

    await client.query({
      data: `mutation {
        automaticDiscountNodes (first: 3) {
          edges {
            node {
              id
              automaticDiscount {
                __typename
                ... on DiscountAutomaticBxgy {
                  status
                  title
                }
              }
            }
          }
        }
      }`,
    });
  } catch (err) {
    console.log(`failed to process request ${err}`);
    status = 500;
    error = err.message;
  }

  res.status(status).send({ success: status === 200, error });
});

// get price rules
app.get('/api/price-rule/list', async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const data = await shopify.api.rest.PriceRule.all({ session: session });
    res.status(200).send(data);
  } catch (err) {
    console.log('err: ', err);
  }
});

// get discounts
/* app.get('/api/discounts/list', async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const data = await shopify.api.rest.DiscountCode.all({ session: session });
    res.status(200).send(data);
  } catch (err) {
    console.log('err: ', err);
  }
});
 */
// </custom endpoints> ---

app.get('/api/products/count', async (_req, res) => {
  const countData = await shopify.api.rest.Product.count({
    session: res.locals.shopify.session,
  });
  res.status(200).send(countData);
});

app.get('/api/products/create', async (_req, res) => {
  let status = 200;
  let error = null;

  try {
    await productCreator(res.locals.shopify.session);
  } catch (e) {
    console.log(`Failed to process products/create: ${e.message}`);
    status = 500;
    error = e.message;
  }
  res.status(status).send({ success: status === 200, error });
});

app.use(shopify.cspHeaders());
app.use(serveStatic(STATIC_PATH, { index: false }));

app.use('/*', shopify.ensureInstalledOnShop(), async (_req, res, _next) => {
  return res
    .status(200)
    .set('Content-Type', 'text/html')
    .send(readFileSync(join(STATIC_PATH, 'index.html')));
});

app.listen(PORT);
