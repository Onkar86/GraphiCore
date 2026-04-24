/**
 * Trigger Razorpay checkout.
 * Loads the Razorpay script dynamically and opens the payment widget.
 *
 * @param {object} options
 * @param {string} options.razorpayOrderId
 * @param {number} options.amount         - in paise
 * @param {string} options.productName
 * @param {object} options.user           - { name, email }
 * @param {function} options.onSuccess    - called with { razorpayPaymentId, razorpayOrderId, razorpaySignature }
 * @param {function} options.onDismiss    - called when modal closed without payment
 */
export const openRazorpayCheckout = (options) => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      const rzp = new window.Razorpay({
        key:         process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount:      options.amount,
        currency:    'INR',
        order_id:    options.razorpayOrderId,
        name:        'GraphicsWale',
        description: options.productName,
        prefill: {
          name:  options.user?.name  || '',
          email: options.user?.email || '',
        },
        theme: { color: '#6366f1' },
        handler: (response) => {
          resolve({
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId:   response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });
          if (options.onSuccess) options.onSuccess(response);
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment dismissed'));
            if (options.onDismiss) options.onDismiss();
          },
        },
      });
      rzp.open();
    };
    script.onerror = () => reject(new Error('Failed to load Razorpay script'));
    document.body.appendChild(script);
  });
};
