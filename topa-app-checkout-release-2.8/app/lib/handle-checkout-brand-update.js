import { json } from '@remix-run/node';

export default async function handleCheckoutBrandUpdate({
  request,
  params,
  authenticate,
}) {
  const { id } = params;
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();

  if (request.method !== 'POST' && request.method !== 'DELETE') {
    return json({ errors: [{ message: 'Method not allowed' }] });
  }

  const fieldData = JSON.parse(formData.get('data'));
  const checkoutProfileId = `gid://shopify/CheckoutProfile/${id}`;
  const checkoutBrandingInput = {
    customizations: {
      headingLevel1: {
        typography: fieldData.headingLevel1,
      },
      headingLevel2: {
        typography: fieldData.headingLevel2,
      },
      headingLevel3: {
        typography: fieldData.headingLevel3,
      },
      "primaryButton": {
        "typography": {
          "font": fieldData.primaryButtonFont,
        },
        "cornerRadius": fieldData.primaryButtonCornerRadius,
      },
      "secondaryButton": {
        "typography": {
          "font": fieldData.secondaryButtonFont,
        },
        "cornerRadius": fieldData.secondaryButtonCornerRadius,
      },
    },
    "designSystem": {
      "typography": {
        "primary": {
          "customFontGroup": {
            "base": {
              "genericFileId": "",
              "weight": 1
            },
            "bold": {
              "genericFileId": "",
              "weight": 1
            },
            "loadingStrategy": "AUTO"
          },
        },
        "secondary": {
          "customFontGroup": {
            "base": {
              "genericFileId": "",
              "weight": 1
            },
            "bold": {
              "genericFileId": "",
              "weight": 1
            },
            "loadingStrategy": "AUTO"
          },
        },
      }
    }
  };

  if (request.method === 'POST') {
    const hasPrimaryBase = fieldData.primaryBaseFile && fieldData.primaryBaseWeight !== 'unset';
    const hasPrimaryBold = fieldData.primaryBoldFile && fieldData.primaryBoldWeight !== 'unset';
    const hasSecondaryBase = fieldData.secondaryBaseFile && fieldData.secondaryBaseWeight !== 'unset';
    const hasSecondaryBold = fieldData.secondaryBoldFile && fieldData.secondaryBoldWeight !== 'unset';

    if (hasPrimaryBase) {
      checkoutBrandingInput.designSystem.typography.primary.customFontGroup.base.genericFileId = fieldData.primaryBaseFile;
      checkoutBrandingInput.designSystem.typography.primary.customFontGroup.base.weight = Number(fieldData.primaryBaseWeight);
    }

    if (hasPrimaryBold) {
      checkoutBrandingInput.designSystem.typography.primary.customFontGroup.bold.genericFileId = fieldData.primaryBoldFile;
      checkoutBrandingInput.designSystem.typography.primary.customFontGroup.bold.weight = Number(fieldData.primaryBoldWeight);
    }

    if (hasSecondaryBase) {
      checkoutBrandingInput.designSystem.typography.secondary.customFontGroup.base.genericFileId = fieldData.secondaryBaseFile;
      checkoutBrandingInput.designSystem.typography.secondary.customFontGroup.base.weight = Number(fieldData.secondaryBaseWeight);
    }

    if (hasSecondaryBold) {
      checkoutBrandingInput.designSystem.typography.secondary.customFontGroup.bold.genericFileId = fieldData.secondaryBoldFile;
      checkoutBrandingInput.designSystem.typography.secondary.customFontGroup.bold.weight = Number(fieldData.secondaryBoldWeight);
    }
  }

  if (request.method === 'DELETE') {
    checkoutBrandingInput.customizations = null;
    checkoutBrandingInput.designSystem = null;
  }

  const mutationResp = await admin.graphql(
    `mutation checkoutBrandingUpsert($checkoutBrandingInput: CheckoutBrandingInput!, $checkoutProfileId: ID!) {
      checkoutBrandingUpsert(checkoutBrandingInput: $checkoutBrandingInput, checkoutProfileId: $checkoutProfileId) {
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        checkoutProfileId,
        checkoutBrandingInput,
      }
    }
  )

  const responseJson = await mutationResp.json();
  const errors = responseJson.data.checkoutBrandingUpsert?.userErrors;
  return json({ errors });
}
