import '@shopify/ui-extensions/preact';
import {render} from "preact";

export default async () => {
  render(<Extension />, document.body)
};

function Extension() {
  const {storefrontUrl} = shopify.shop;
  const i18n = shopify.i18n;
  const translate = (key, replacements) => i18n.translate(key, replacements);
  const linkText = translate("cartLinkText");

  const handleClick = () => {
    shopify.analytics.publish('return_to_cart_clicked', {
      event_category: 'ecommerce',
      event_location: 'Checkout',
      event_action: 'return_to_cart',
      event_label: linkText,
      click_url: '/cart',
    });
  };

  return (
    <s-stack direction='inline'>
      <s-link href={new URL("/cart", storefrontUrl).href} onClick={handleClick}>
        <s-stack direction='inline' alignItems='center' gap='small-500'>
          <s-icon type="chevron-left" size='small' /><s-text>{linkText}</s-text>
        </s-stack>
      </s-link>
    </s-stack>
  );
}