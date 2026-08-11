import {
  Card,
  Page,
  Layout,
  TextContainer,
  Text,
  ButtonGroup,
  Button,
  Banner,
  TextField,
  Stack,
  PageActions,
  ChoiceList,
  Modal,
  List,
  Checkbox,
  Form,
} from '@shopify/polaris';

import { TitleBar } from '@shopify/app-bridge-react';
import React, { useCallback, useState } from 'react';
import { useForm, useField } from '@shopify/react-form';
import { CurrencyCode } from '@shopify/react-i18n';
import metafields from '../metafields';
import shopify from '../../shopify';

import {
  ActiveDatesCard,
  CombinationCard,
  DiscountClass,
  DiscountMethod,
  MethodCard,
  DiscountStatus,
  RequirementType,
  SummaryCard,
  UsageLimitsCard,
  onBreadcrumbAction,
} from '@shopify/discount-app-components';

import { useAppBridge } from '@shopify/app-bridge-react';
import { useAuthenticatedFetch } from '../hooks';
import { json, redirect } from 'react-router-dom';

const productList = ['iphone', 'macbook', 'watch'];
// const productList = await shopify.rest.Product.all({ session: session });
const collections = ['phones', 'laptop', 'watch'];
const tagList = ['installment'];
const todaysDate = new Date();

export default function CreateDiscount() {
  const app = useAppBridge();
  const [isFirstButtonActive, setIsFirstButtonActive] = useState(true);
  const [isSecondButtonActive, setIsSecondButtonActive] = useState(true);
  const [selected, setSelected] = useState(['COLLECTIONS']);
  const [products, setProducts] = useState([]);
  const [tags, setTags] = useState([]);
  const [active, setActive] = useState(false);
  const [checked, setChecked] = useState(false);
  const [theCollection, setTheCollections] = useState(collections);
  const [change, setChange] = useState(true);
  const [onlyOne, setOnlyOne] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState({
    CollectionsList: [],
    response: [],
  });
  const currencyCode = CurrencyCode.Php;
  // target api in backend - provide auth token
  const authenticatedFetch = useAuthenticatedFetch();
  // cache the state
  const handleChangeModel = useCallback(() => setActive(!active), [active]);
  const activator = <Button onClick={handleChangeModel}>Browser</Button>;

  // if it applies to collections or only a product
  const handleChange = (value) => {
    if (value[0] == 'COLLECTIONS') {
      setSelected(value);
      setChange(true);
      setTheCollections(collections);
    } else if (value[0] == 'PRODUCT') {
      setSelected(value);
      setChange(false);
      setProducts(productList);
    } else {
      setSelected(value);
      setChange(false);
      setTags(tagList);
    }
  };

  // search for specific product
  const handleSearch = (e) => {
    // if search is empty, return all products
    if (e.target.value === '') {
      setProducts(productList);
      return;
      // filter based on onkey input
    } else {
      const filterProductList = products.filter((item) => item.toLowerCase().includes(e.target.value.toLowerCase()));
      setProducts(filterProductList);
    }
  };

  // search for collections
  const handleSearchSecond = (e) => {
    if (e.target.value === '') {
      setTheCollections(collections);
      return;
    } else {
      const filterProductList = collections.filter((item) => item.toLowerCase().includes(e.target.value.toLowerCase()));
      setTheCollections(filterProductList);
    }
  };

  // search for tags
  const handleSearchTag = (e) => {
    if (e.target.value === '') {
      setTags(collections);
      return;
    } else {
      const filterTagList = tagList.filter((item) => item.toLowerCase().includes(e.target.value.toLowerCase()));
      setTags(filterTagList);
    }
  };

  const handleChangeCheckbox = (e) => {
    const { value, checked } = e.target;
    const { CollectionsList } = selectedCollection;
    console.log(`${value} is ${checked}`);
    // if check, inject the collections with the value
    if (checked) {
      setChecked(checked);
      setSelectedCollection({
        CollectionsList: [...CollectionsList, value],
      });
    } else {
      // filter collections instead
      setChecked(checked);
      setSelectedCollection({
        CollectionsList: CollectionsList.filter((e) => e !== value),
      });
    }
  };

  const {
    fields: {
      discountTitle,
      discountCode,
      discountMethod,
      combinesWith,
      requirementType,
      requirementSubtotal,
      requirementQuantity,
      usageTotalLimit,
      usageOncePerCustomer,
      startDate,
      endDate,
      configuration,
      collection,
      dProducts, // products
    },
    submit,
    submitting,
    dirty,
    reset,
    submitErrors,
    makeClean,
  } = useForm({
    // inject the fields state
    fields: {
      discountTitle: useField(''),
      discountMethod: useField(DiscountMethod.Code),
      discountCode: useField(''),
      combinesWith: useField({
        orderDiscounts: false,
        productDiscounts: false,
        shippingDiscounts: false,
      }),
      requirementType: useField(RequirementType.None),
      requirementSubtotal: useField('0'),
      requirementQuantity: useField('0'),
      usageTotalLimit: useField(null),
      usageOncePerCustomer: useField(false),
      startDate: useField(todaysDate),
      endDate: useField(null),
      dProducts: useField(),
      collection: useState(),
      configuration: {
        quantity: useField('1'),
        percentage: useField(''),
        value: useField(''),
      },
    },

    onSubmit: async (form) => {
      console.log(form, 'Form data');
      // inject forms
      const discount = {
        functionId: FUNCTION_ID,
        combinesWith: form.combinesWith,
        startsAt: form.startDate,
        endsAt: form.endDate,
        metafields: [
          {
            namespace: metafields.namespace,
            key: metafields.key,
            type: 'json',
            value: JSON.stringify({
              quantity: parseInt(form.configuration.quantity),
              percentage: parseFloat(form.configuration.percentage),
            }),
          },
        ],
      };

      // response for automatic or code discounts
      let response;
      if (form.discountMethod === DiscountMethod.Automatic) {
        response = await authenticatedFetch('/api/discounts/automatic', {
          method: POST,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            discount: {
              ...discount,
              title: form.discountTitle,
            },
          }),
        });
      } else {
        response = await authenticatedFetch('api/discounts/code', {
          method: POST,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            discount: {
              ...discount,
              title: form.discountTitle,
            },
          }),
        });
      }

      // error handling
      const { errors, data } = await response.json();
      const remoteErrors = errors || data?.discountCreate?.userErrors;

      if (remoteErrors?.length > 0) {
        return { status: 'fail', errors: remoteErrors };
      }

      redirect.dispatch(Redirect.Action.ADMIN_SECTION, {
        name: Redirect.ResourceType.Discount,
      });

      return { status: 'success' };
    },
  });

  // cache value or state
  const handleFirstButtonClick = useCallback(() => {
    if (isFirstButtonActive) return;
    setIsFirstButtonActive(true);
  }, [isFirstButtonActive]);

  const handleSecondButtonClick = useCallback(() => {
    if (isSecondButtonActive) return;
    setIsSecondButtonActive(true);
  }, [isSecondButtonActive]);

  // error of banner that will be displayed to user
  const errorBanner =
    submitErrors.length > 0 ? (
      <Layout.Section>
        <Banner status='critical'>
          <p>There were issues with your form submission:</p>
          <ul>
            {submitErrors.map(({ message }, index) => {
              return <li key={`${message}${index}`}>{message}</li>;
            })}
          </ul>
        </Banner>
      </Layout.Section>
    ) : null;

  return (
    <Page
      title='Create Discounts Custom'
      primaryAction={{
        content: 'Save',
        onAction: submit,
        disabled: !dirty,
        loading: submitting,
      }}
    >
      <Layout>
        <Layout.Section>
          <form onSubmit={submit} action=''>
            <MethodCard
              title='volume'
              discountTitle={discountTitle}
              discountClass={DiscountClass.Product}
              discountCode={discountCode}
              discountMethod={discountMethod}
            ></MethodCard>

            <Card title='value'>
              <Card.Section>
                <Stack>
                  <ButtonGroup>
                    <Button pressed={isFirstButtonActive} onClick={handleFirstButtonClick}>
                      Percentage
                    </Button>

                    <Button pressed={isSecondButtonActive} onClick={handleSecondButtonClick}>
                      Fixed Amount
                    </Button>
                  </ButtonGroup>

                  {isFirstButtonActive ? (
                    <TextField {...configuration.percentage} suffix='%' placeholder='0' />
                  ) : (
                    <TextField {...configuration.value} suffix='Php' placeholder='0.00' />
                  )}
                </Stack>

                <ChoiceList
                  title='Apply to'
                  choices={[
                    { label: 'Specific Collections', value: 'COLLECTIONS' },
                    { label: 'Specific Products', value: 'PRODUCTS' },
                    { label: 'Specific Tags', value: 'TAGS' },
                  ]}
                  selected={selected}
                  onChange={handleChange}
                />

                <Stack>
                  {change ? <TextField {...configuration.value} /> : <TextField {...configuration.value} />}

                  <div>
                    {change ? (
                      <Modal
                        activator={activator}
                        open={active}
                        onClose={handleChangeModel}
                        title='Add Collections'
                        primaryAction={{
                          content: 'Add',
                          onAction: handleChangeModel,
                        }}
                        secondaryActions={[
                          {
                            content: 'Cancel',
                            onAction: handleChangeModel,
                          },
                        ]}
                      >
                        <input
                          type='text'
                          onChange={handleSearchSecond}
                          style={{
                            width: '90%',
                            padding: '10px',
                            marginLeft: '30px',
                          }}
                        />

                        <Modal.Section>
                          <Stack>
                            <form>
                              <List>
                                {collections &&
                                  collections.map((item, index) => {
                                    return (
                                      <List.Item key={index}>
                                        <input
                                          type='checkbox'
                                          value={item}
                                          checked={checked}
                                          onChange={handleChangeCheckbox}
                                        />
                                        <label>{item}</label>
                                      </List.Item>
                                    );
                                  })}
                              </List>
                            </form>
                          </Stack>
                        </Modal.Section>
                      </Modal>
                    ) : (
                      <Modal
                        activator={activator}
                        open={active}
                        onClose={handleChangeModel}
                        title='Add Product'
                        primaryAction={{
                          content: 'Add',
                          onAction: handleChangeModel,
                        }}
                        secondaryActions={[
                          {
                            content: 'Cancel',
                            onAction: handleChangeModel,
                          },
                        ]}
                      >
                        <input
                          type='text'
                          onChange={handleSearch}
                          style={{
                            width: '90%',
                            padding: '10px',
                            marginLeft: '30px',
                          }}
                        />

                        <Modal.Section>
                          <Stack>
                            <form>
                              <List>
                                {productList &&
                                  productList.map((item, index) => {
                                    return (
                                      <List.Item key={index}>
                                        <input
                                          type='checkbox'
                                          value={item}
                                          checked={checked}
                                          onChange={handleChangeCheckbox}
                                        />
                                        <label>{item}</label>
                                      </List.Item>
                                    );
                                  })}
                              </List>
                            </form>
                          </Stack>
                        </Modal.Section>
                      </Modal>
                    )}
                  </div>
                </Stack>
              </Card.Section>
            </Card>

            {discountMethod.value === DiscountMethod.Code && (
              <UsageLimitsCard totalUsageLimit={usageTotalLimit} oncePerCustomer={usageOncePerCustomer} />
            )}

            <CombinationCard
              combinableDiscountTypes={combinesWith}
              discountClass={DiscountClass.Product}
              discountDescriptor={
                discountMethod.value === DiscountMethod.Automatic ? discountTitle.value : discountCode.value
              }
            />

            <ActiveDatesCard startDate={startDate} endDate={endDate} timezoneAbbreviation='PHT' />
          </form>
        </Layout.Section>

        <Layout.Section secondary>
          <SummaryCard
            header={{
              discountMethod: discountMethod.value,
              discountDescriptor:
                discountMethod.value === DiscountMethod.Automatic ? discountTitle.value : discountCode.value,
              appDiscountType: 'volume',
              isEditing: false,
            }}
            performance={{
              status: DiscountStatus.Scheduled,
              usageCount: 0,
            }}
            minimumRequirements={{
              requirementType: requirementType.value,
              subtotal: requirementSubtotal.value,
              quantity: requirementQuantity.value,
              currencyCode: currencyCode,
            }}
            usageLimits={{
              oncePerCustomer: usageOncePerCustomer.value,
              totalUsageLimit: usageTotalLimit.value,
            }}
            activeDates={{
              startDate: startDate.value,
              endDate: endDate.value,
            }}
          />
        </Layout.Section>
        <Layout.Section>
          <PageActions
            primaryAction={{
              content: 'Save Discount',
              onAction: submit,
              disabled: !dirty,
              loading: submitting,
            }}
            secondaryActions={[
              {
                content: 'discard',
                onAction: () => onBreadcrumbAction(redirect, true),
              },
            ]}
          />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
