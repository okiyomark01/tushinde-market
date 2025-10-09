
import React, { useMemo, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { OrderStatus, PaymentMethod } from '../types';
import type { Order, Product, Vendor, User } from '../types';
import Spinner from '../components/Spinner';
import { ICONS } from '../constants';
import ContactVendorModal from '../components/ContactVendorModal';

const UserProfilePage: React.FC = () => {
  const { currentUser, isAuthenticated } = useAuth();
  const { orders, products, loading, getVendorById } = useData();
  const [contactModalInfo, setContactModalInfo] = useState<{isOpen: boolean; vendorName: string; orderId: string} | null>(null);
  const typedUser = currentUser as User;

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders
        .filter(order => order.customerId === currentUser.id)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [currentUser, orders]);
  
  const getProductById = (id: string): Product | undefined => {
      return products.find(p => p.id === id);
  }
  
  const progressSteps: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.SHIPPED, OrderStatus.COMPLETED];

  if (loading) {
    return (
        <div className="flex justify-center items-center h-96">
            <Spinner size="lg" />
        </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/" />;
  }
  
  const getStatusColor = (status: string) => {
    switch(status) {
        case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
        case 'shipped': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300';
        case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
        case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
        default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  }

  const getProgressWidth = (status: OrderStatus) => {
    switch (status) {
        case OrderStatus.PENDING: return '10%';
        case OrderStatus.SHIPPED: return '50%';
        case OrderStatus.COMPLETED: return '100%';
        default: return '0%';
    }
  };


  return (
    <>
    <div className="space-y-8 animate-fade-in">
      <h1 className="text-3xl font-bold text-dark-gray dark:text-white">My Profile</h1>
      
      {/* User Information Card */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-dark-gray dark:text-white mb-4 border-b dark:border-gray-700 pb-2">Account Details</h2>
        <div className="space-y-3">
          <div>
            <span className="font-semibold text-gray-600 dark:text-gray-400">Name:</span>
            <p className="text-lg text-dark-gray dark:text-white">{currentUser.name}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-600 dark:text-gray-400">Email:</span>
            <p className="text-lg text-dark-gray dark:text-white">{currentUser.email}</p>
          </div>
           {typedUser.mobileNumber && (
             <div>
              <span className="font-semibold text-gray-600 dark:text-gray-400">Mobile Number:</span>
              <p className="text-lg text-dark-gray dark:text-white">{typedUser.mobileNumber}</p>
            </div>
          )}
          <div>
            <span className="font-semibold text-gray-600 dark:text-gray-400">Role:</span>
            <p className="text-lg text-dark-gray dark:text-white capitalize">{currentUser.role}</p>
          </div>
           {typedUser.lastDeliveryLocation && (
            <div>
              <span className="font-semibold text-gray-600 dark:text-gray-400">Default Delivery Location:</span>
              <p className="text-lg text-dark-gray dark:text-white">{typedUser.lastDeliveryLocation}</p>
            </div>
          )}
        </div>
      </div>

      {/* Order History */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-dark-gray dark:text-white mb-4 border-b dark:border-gray-700 pb-2">Order History</h2>
        {userOrders.length > 0 ? (
          <div className="space-y-6">
            {userOrders.map(order => {
                // FIX: Explicitly specify the type for `Set` to prevent it from being inferred as `Set<unknown>`, which resolves the subsequent error in the `.map()` call.
                const orderVendors = [...new Set<string>(order.vendorIds)].map(id => getVendorById(id)).filter((v): v is Vendor => v !== undefined);
                return (
              <div key={order.id} className="border dark:border-gray-700 rounded-lg p-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                  <div>
                    <p className="font-bold text-lg dark:text-white">Order ID: <span className="font-mono text-sm text-gray-600 dark:text-gray-400">{order.id}</span></p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Placed on: {order.createdAt.toLocaleDateString()}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Delivering to: <span className="font-medium dark:text-gray-300">{order.deliveryLocation}</span></p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Contact #: <span className="font-medium dark:text-gray-300">{order.customerMobileNumber}</span></p>
                    {order.paymentMethod === PaymentMethod.COD && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">Payment: <span className="font-medium dark:text-gray-300">Pay on Delivery</span></p>
                    )}
                  </div>
                  <div className="mt-2 sm:mt-0 text-right">
                     <p className="text-lg font-semibold dark:text-white">Ksh {order.total.toFixed(2)}</p>
                     {order.status === OrderStatus.CANCELLED && (
                        <span className={`mt-1 px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${getStatusColor(order.status)}`}>
                            {order.status}
                        </span>
                     )}
                  </div>
                </div>

                {order.status !== OrderStatus.CANCELLED && (
                    <div className="mb-6">
                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5">
                            <div 
                                className="bg-primary h-2.5 rounded-full transition-all duration-500 ease-out" 
                                style={{ width: getProgressWidth(order.status) }}
                            ></div>
                        </div>
                        {/* Status Labels */}
                        <div className="flex justify-between text-sm mt-2">
                            {progressSteps.map((step, index) => {
                                const currentStepIndex = progressSteps.indexOf(order.status);
                                const isCurrent = currentStepIndex === index;
                                const isCompleted = currentStepIndex > index;
                                
                                let textColor = 'text-medium-gray dark:text-gray-400';
                                if (isCurrent) textColor = 'text-primary font-bold';
                                if (isCompleted) textColor = 'text-dark-gray dark:text-gray-200';

                                return (
                                    <span key={step} className={`capitalize ${textColor}`}>
                                        {step}
                                    </span>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <div className="md:col-span-2">
                       <h4 className="font-semibold mb-2 dark:text-white">Items:</h4>
                       <div className="space-y-2">
                           {order.items.map((item, index) => {
                               const product = getProductById(item.productId);
                               return (
                                   <div key={index} className="flex items-center text-sm border-t dark:border-gray-700 pt-2 first:border-t-0 first:pt-0">
                                       <img src={product?.images[0] || `https://picsum.photos/seed/${item.productId}/100/100`} alt={product?.title} className="w-12 h-12 object-cover rounded mr-4" />
                                       <div className="flex-grow">
                                           <Link to={`/product/${item.productId}`} className="font-semibold dark:text-white hover:text-primary">{product?.title || 'Product not found'}</Link>
                                           <p className="text-gray-500 dark:text-gray-400">Qty: {item.quantity}</p>
                                       </div>
                                       <p className="font-medium dark:text-white">Ksh {(item.price * item.quantity).toFixed(2)}</p>
                                   </div>
                               )
                           })}
                       </div>
                   </div>
                   <div>
                       <h4 className="font-semibold mb-2 dark:text-white">Vendors:</h4>
                       <div className="space-y-2 text-sm">
                           {orderVendors.map(vendor => (
                               <div key={vendor.id} className="flex justify-between items-center bg-light-gray dark:bg-gray-700 p-2 rounded-md">
                                   <span className="font-medium text-dark-gray dark:text-gray-200">{vendor.businessName}</span>
                                   <button onClick={() => setContactModalInfo({isOpen: true, vendorName: vendor.businessName, orderId: order.id})} className="text-primary hover:underline text-xs font-bold">Contact</button>
                               </div>
                           ))}
                       </div>
                   </div>
                </div>

                {order.status !== OrderStatus.CANCELLED && (
                    <div className="mt-4 pt-4 border-t dark:border-gray-700">
                        <h4 className="font-semibold mb-2 text-sm dark:text-white">Tracking Information:</h4>
                        {order.status === OrderStatus.SHIPPED || order.status === OrderStatus.COMPLETED ? (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                    Tracking Number: <span className="font-mono bg-gray-100 dark:bg-gray-600 p-1 rounded text-dark-gray dark:text-gray-200 font-medium">{order.trackingNumber || 'N/A'}</span>
                                </p>
                                {order.trackingNumber && (
                                    <a 
                                        href={`https://www.google.com/search?q=${order.trackingNumber}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="bg-secondary text-white text-xs font-bold py-2 px-3 rounded-md hover:bg-secondary-hover transition-colors"
                                    >
                                        Track Package
                                    </a>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                                Tracking details will be available once the order has been shipped.
                            </p>
                        )}
                    </div>
                )}
              </div>
            )})}
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400">You haven't placed any orders yet.</p>
        )}
      </div>
    </div>
    {contactModalInfo?.isOpen && (
        <ContactVendorModal
            isOpen={contactModalInfo.isOpen}
            onClose={() => setContactModalInfo(null)}
            vendorName={contactModalInfo.vendorName}
            defaultSubject={`Issue with Order: ${contactModalInfo.orderId}`}
        />
    )}
    </>
  );
};

export default UserProfilePage;