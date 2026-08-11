import { LATEST_API_VERSION } from "@shopify/shopify-app-remix/server";

export const triggerGqlHandler = async ({
  session,
  query,
  variables = {},
}) => {
  if (!session) {
    throw new Error('No session');
  }

  if (!session.shop) {
    throw new Error('No session shop');
  }

  if (!session.accessToken) {
    throw new Error('No session accessToken');
  }

  if (!query) {
    throw new Error('No query');
  }

  return fetch(`https://${session.shop}/admin/api/${LATEST_API_VERSION}/graphql.json`, {
    headers: {
      'X-Shopify-Access-Token': session.accessToken,
      'Content-Type': 'application/json',
    },
    method: 'POST',
    body: JSON.stringify({
      query,
      variables,
    }),
  });
}
