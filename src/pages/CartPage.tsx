
import React, { useState, useEffect } from 'react';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { Link, useNavigate } from 'react-router-dom';
import { ICONS } from '../constants';
import { OrderStatus, PaymentMethod } from '../types';
import type { CartItem, User } from '../types';
import { useToaster } from '../hooks/useToaster';
import LoadingOverlay from '../components/LoadingOverlay';

const CartPage: React.FC = () => {
  const { cartItems, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
  const { isAuthenticated, currentUser, updateCurrentUser } = useAuth();
  const { addOrder, updateUser } = useData();
  const { addToast } = useToaster();
  const navigate = useNavigate();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  useEffect(() => {
    // Pre-fill location and mobile if user has them saved
    const typedUser = currentUser as User;
    if (typedUser) {
      if (typedUser.lastDeliveryLocation) {
        setDeliveryLocation(typedUser.lastDeliveryLocation);
      }
      if (typedUser.mobileNumber) {
        setMobileNumber(typedUser.mobileNumber);
      }
    }
  }, [currentUser]);

  const getCartItemId = (item: CartItem) => {
    return item.variantId ? `${item.product.id}-${item.variantId}` : item.product.id;
  }

  const handleCheckout = async () => {
    if (!isAuthenticated || !currentUser) {
      addToast('Please log in to proceed with checkout.', 'warning');
      return;
    }
    if (cartItems.length === 0) {
        addToast('Your cart is empty.', 'error');
        return;
    }
     if (!deliveryLocation.trim()) {
      addToast('Please enter a delivery location.', 'warning');
      return;
    }
     if (!mobileNumber.trim()) {
      addToast('Please enter a mobile number.', 'warning');
      return;
    }
    
    setIsCheckingOut(true);
    
    // FIX: Explicitly specify the type for `Set` to prevent it from being inferred as `Set<unknown>`.
    const vendorIds = [...new Set<string>(cartItems.map(item => item.product.vendorId))];

    await addOrder({
      customerId: currentUser.id,
      items: cartItems.map(item => {
        const variant = item.product.variants?.find(v => v.id === item.variantId);
        return {
          productId: item.product.id,
          variantId: item.variantId,
          quantity: item.quantity,
          price: variant ? variant.price : item.product.price,
        }
      }),
      total: cartTotal,
      status: OrderStatus.PENDING,
      vendorIds: vendorIds,
      paymentMethod: PaymentMethod.COD,
      deliveryLocation: deliveryLocation.trim(),
      customerMobileNumber: mobileNumber.trim(),
    });
    
    // Update user's last used location and mobile number
    const updatedUserData = {
        lastDeliveryLocation: deliveryLocation.trim(),
        mobileNumber: mobileNumber.trim()
    };
    updateUser(currentUser.id, updatedUserData);
    updateCurrentUser(updatedUserData);

    clearCart();
    setIsCheckingOut(false);
    addToast('Order placed successfully! You will pay on delivery.', 'success');
    navigate('/profile');
  };

  const renderItemDetails = (item: CartItem) => {
      const variant = item.product.variants?.find(v => v.id === item.variantId);
      const price = variant ? variant.price : item.product.price;

      return (
        <>
            <h2 className="text-lg font-semibold dark:text-white">{item.product.title}</h2>
            {variant && (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                    {Object.entries(variant.options).map(([key, value]) => (
                        <span key={key} className="mr-2">
                            {key}: <strong>{value}</strong>
                        </span>
                    ))}
                </div>
            )}
            <p className="text-gray-500 dark:text-gray-400">Ksh {price.toFixed(2)}</p>
        </>
      )
  }

  return (
    <>
      {isCheckingOut && <LoadingOverlay message="Placing Your Order..." />}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-lg shadow-lg animate-fade-in">
        <h1 className="text-3xl font-bold text-dark-gray dark:text-white mb-6">Shopping Cart</h1>
        {cartItems.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-xl text-gray-500 dark:text-gray-400 mb-4">Your cart is empty.</p>
            <Link to="/" className="bg-primary text-white font-bold py-2 px-4 rounded hover:bg-primary-hover transition-colors">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map(item => {
                const cartItemId = getCartItemId(item);
                const variant = item.product.variants?.find(v => v.id === item.variantId);
                const price = variant ? variant.price : item.product.price;
                const image = variant?.image || item.product.images[0];
                const stock = variant ? variant.stock : item.product.stock;
                return (
                    <div key={cartItemId} className="flex flex-wrap items-center justify-between gap-y-4 gap-x-2 p-4 border dark:border-gray-700 rounded-lg">
                        {/* Image & Details */}
                        <div className="flex items-center gap-4 flex-grow min-w-[250px]">
                            <img src={image} alt={item.product.title} className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-md flex-shrink-0"/>
                            <div className="flex-grow">
                                {renderItemDetails(item)}
                            </div>
                        </div>

                        {/* Controls, Price, Remove */}
                        <div className="flex items-center gap-2 sm:gap-4 flex-grow justify-end min-w-[280px]">
                            <div className="flex items-center border dark:border-gray-600 rounded-lg">
                                <button
                                    onClick={() => updateQuantity(cartItemId, item.quantity - 1)}
                                    className="px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-l-lg transition-colors"
                                    aria-label={item.quantity === 1 ? "Remove item" : "Decrease quantity"}
                                >
                                    {item.quantity === 1 ? ICONS.trash : ICONS.minus}
                                </button>
                                <input
                                    type="text"
                                    value={item.quantity}
                                    readOnly
                                    className="w-12 text-center border-l border-r dark:border-gray-600 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none"
                                    aria-label="Current quantity"
                                />
                                <button
                                    onClick={() => updateQuantity(cartItemId, item.quantity + 1)}
                                    className="px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-r-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={item.quantity >= stock}
                                    aria-label="Increase quantity"
                                >
                                    {ICONS.plus}
                                </button>
                            </div>
                            <p className="w-24 text-right font-semibold dark:text-white">Ksh {(price * item.quantity).toFixed(2)}</p>
                            <button onClick={() => removeFromCart(cartItemId)} className="text-gray-500 hover:text-red-500">
                                {ICONS.trash}
                            </button>
                        </div>
                    </div>
                )
              })}
            </div>
            <div className="bg-light-gray dark:bg-gray-700 p-6 rounded-lg">
              <h2 className="text-2xl font-bold mb-4 dark:text-white">Order Summary</h2>
              <div className="space-y-4 mb-4">
                  <div>
                      <label htmlFor="deliveryLocation" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Delivery Location</label>
                      <input
                          type="text"
                          id="deliveryLocation"
                          value={deliveryLocation}
                          onChange={e => setDeliveryLocation(e.target.value)}
                          placeholder="e.g., 123 Main St, Nairobi"
                          className="shadow-sm appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-600 dark:border-gray-500 dark:text-white dark:placeholder-gray-400"
                          required
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Your last used location is pre-filled.</p>
                  </div>
                   <div>
                      <label htmlFor="mobileNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mobile Number</label>
                      <input
                          type="tel"
                          id="mobileNumber"
                          value={mobileNumber}
                          onChange={e => setMobileNumber(e.target.value)}
                          placeholder="e.g., 0712345678"
                          className="shadow-sm appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-600 dark:border-gray-500 dark:text-white dark:placeholder-gray-400"
                          required
                      />
                       <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">For delivery coordination.</p>
                  </div>
              </div>

              <div className="flex justify-between mb-2 text-gray-600 dark:text-gray-300">
                <span>Subtotal</span>
                <span className="font-semibold dark:text-white">Ksh {cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2 text-gray-600 dark:text-gray-300">
                <span>Shipping</span>
                <span className="font-semibold dark:text-white">FREE</span>
              </div>
              <div className="flex justify-between mb-2 text-gray-600 dark:text-gray-300">
                <span>Payment Method</span>
                <span className="font-semibold dark:text-white">Pay on Delivery</span>
              </div>
              <hr className="my-4 dark:border-gray-600"/>
              <div className="flex justify-between text-xl font-bold mb-6 dark:text-white">
                <span>Total</span>
                <span>Ksh {cartTotal.toFixed(2)}</span>
              </div>
              <button onClick={handleCheckout} className="w-full bg-secondary hover:bg-secondary-hover text-white font-bold py-3 rounded-lg transition-colors">
                Place Order
              </button>
              <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">(You'll pay on delivery)</p>
              <Link to="/" className="block w-full text-center mt-4 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-900 text-dark-gray dark:text-white font-bold py-3 rounded-lg transition-colors border border-gray-300 dark:border-gray-600">
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default CartPage;