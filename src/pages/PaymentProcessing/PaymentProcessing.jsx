import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./PaymentProcessing.css";

const PAYMENT_ATTEMPT_KEY = "phonepeCheckoutAttempt";

const PaymentProcessing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const returnMerchantOrderId = new URLSearchParams(location.search).get(
    "merchantOrderId"
  );
  const attemptRef = useRef(null);
  const initiationPromiseRef = useRef(null);
  const verificationInProgressRef = useRef(false);
  const [merchantOrderId, setMerchantOrderId] = useState("");
  const [canRetryVerification, setCanRetryVerification] = useState(false);
  const [canRetryInitiation, setCanRetryInitiation] = useState(false);
  const [isInitiating, setIsInitiating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Connecting to secure payment gateway..."
  );

  const initiatePayment = useCallback(() => {
    if (initiationPromiseRef.current) return initiationPromiseRef.current;
    const orderData = attemptRef.current;

    if (!orderData) return Promise.resolve();

    setCanRetryInitiation(false);
    setIsInitiating(true);
    setStatusMessage("Initiating online transaction...");

    const initiationPromise = (async () => {
      try {
        const response = await api.post("/customers/orders/phonepe/initiate", {
          shippingAddressId: orderData.shippingAddressId,
          items: orderData.items,
          idempotencyKey: orderData.idempotencyKey,
        });
        const paymentData = response.data?.data;

        if (!paymentData?.merchantOrderId) {
          throw new Error(
            response.data?.message ||
              "PhonePe did not return an order ID. You can safely retry."
          );
        }

        const updatedAttempt = {
          ...orderData,
          merchantOrderId: paymentData.merchantOrderId,
          orderId: paymentData.orderId,
        };
        attemptRef.current = updatedAttempt;
        sessionStorage.setItem(
          PAYMENT_ATTEMPT_KEY,
          JSON.stringify(updatedAttempt)
        );

        if (!paymentData.checkoutUrl) {
          setMerchantOrderId(paymentData.merchantOrderId);
          setStatusMessage("Checking the existing payment attempt...");
          return;
        }

        window.location.assign(paymentData.checkoutUrl);
      } catch (err) {
        console.warn("PhonePe payment initiation failed:", err);
        const paymentData = err.response?.data?.data;
        if (paymentData?.merchantOrderId) {
          const updatedAttempt = {
            ...orderData,
            merchantOrderId: paymentData.merchantOrderId,
            ...(paymentData.orderId ? { orderId: paymentData.orderId } : {}),
          };
          attemptRef.current = updatedAttempt;
          sessionStorage.setItem(
            PAYMENT_ATTEMPT_KEY,
            JSON.stringify(updatedAttempt)
          );
          setMerchantOrderId(paymentData.merchantOrderId);
          setStatusMessage("Checking the existing payment attempt...");
        } else {
          setStatusMessage(
            err.response?.data?.message ||
              err.message ||
              "Payment setup could not be confirmed. Retry safely to check the same attempt."
          );
          setCanRetryInitiation(true);
        }
      } finally {
        initiationPromiseRef.current = null;
        setIsInitiating(false);
      }
    })();

    initiationPromiseRef.current = initiationPromise;
    return initiationPromise;
  }, []);

  useEffect(() => {
    let orderData;

    try {
      const savedAttempt = sessionStorage.getItem(PAYMENT_ATTEMPT_KEY);
      orderData = savedAttempt ? JSON.parse(savedAttempt) : location.state;

      if (!savedAttempt && orderData) {
        sessionStorage.setItem(PAYMENT_ATTEMPT_KEY, JSON.stringify(orderData));
      }
    } catch (error) {
      console.error("Could not restore PhonePe checkout attempt:", error);
      if (returnMerchantOrderId) {
        setMerchantOrderId(returnMerchantOrderId);
        return;
      }

      navigate("/payment-failed", {
        replace: true,
        state: {
          reason: "Unable to restore your payment attempt. Your cart is unchanged.",
          canFallbackToCod: true,
        },
      });
      return;
    }

    attemptRef.current = orderData || null;
    const storedMerchantOrderId =
      orderData?.merchantOrderId || returnMerchantOrderId;

    if (storedMerchantOrderId) {
      if (orderData && !orderData.merchantOrderId) {
        const updatedAttempt = {
          ...orderData,
          merchantOrderId: storedMerchantOrderId,
        };
        attemptRef.current = updatedAttempt;
        sessionStorage.setItem(
          PAYMENT_ATTEMPT_KEY,
          JSON.stringify(updatedAttempt)
        );
      }
      setMerchantOrderId(storedMerchantOrderId);
      return;
    }

    if (
      !orderData?.shippingAddressId ||
      !orderData?.idempotencyKey ||
      !Array.isArray(orderData.items) ||
      orderData.items.length === 0
    ) {
      navigate("/checkout");
      return;
    }

    initiatePayment();
  }, [
    initiatePayment,
    location.search,
    location.state,
    navigate,
    returnMerchantOrderId,
  ]);

  const verifyPayment = useCallback(async () => {
    if (!merchantOrderId || verificationInProgressRef.current) return;

    verificationInProgressRef.current = true;
    setCanRetryVerification(false);
    setIsVerifying(true);
    setStatusMessage("Checking your payment status with PhonePe...");

    try {
      const response = await api.post("/customers/orders/phonepe/verify", {
        merchantOrderId,
      });
      const verificationData = response.data?.data;
      const paymentStatus = String(
        verificationData?.paymentStatus || ""
      ).toLowerCase();

      if (paymentStatus === "captured") {
        const attempt = attemptRef.current;
        localStorage.removeItem("guestCart");
        window.dispatchEvent(new Event("cartUpdated"));
        sessionStorage.removeItem(PAYMENT_ATTEMPT_KEY);
        navigate("/payment-success", {
          replace: true,
          state: {
            orderId: verificationData.orderId || attempt?.orderId,
            totalAmount: attempt?.totalAmount,
            paymentMethod: "PhonePe",
            customerName: attempt?.customerName,
          },
        });
      } else if (paymentStatus === "failed") {
        sessionStorage.removeItem(PAYMENT_ATTEMPT_KEY);
        navigate("/payment-failed", {
          replace: true,
          state: {
            reason: "PhonePe reported that this payment failed. Your cart is unchanged.",
            canFallbackToCod: true,
          },
        });
      } else {
        setStatusMessage(
          "Your payment is still being processed. Check again in a moment."
        );
        setCanRetryVerification(true);
      }
    } catch (error) {
      setStatusMessage(
        error.response?.data?.message ||
          "We could not confirm your payment yet. You can safely check again."
      );
      setCanRetryVerification(true);
    } finally {
      verificationInProgressRef.current = false;
      setIsVerifying(false);
    }
  }, [merchantOrderId, navigate]);

  useEffect(() => {
    if (merchantOrderId) {
      verifyPayment();
    }
  }, [merchantOrderId, verifyPayment]);

  return (
    <div className="payment-processing-page">
      <div className="payment-processing-card">
        <div className="payment-loader"></div>

        <h2>Processing Your Payment</h2>

        <p>{statusMessage}</p>

        <span className="payment-provider">Powered by PhonePe</span>

        {canRetryVerification && (
          <button onClick={verifyPayment} disabled={isVerifying}>
            {isVerifying ? "Checking..." : "Check Payment Status"}
          </button>
        )}

        {canRetryInitiation && (
          <button onClick={initiatePayment} disabled={isInitiating}>
            {isInitiating ? "Retrying..." : "Retry Payment Setup"}
          </button>
        )}

        {!merchantOrderId && (
          <button onClick={() => navigate("/checkout")}>
            Back to Checkout
          </button>
        )}
      </div>
    </div>
  );
};

export default PaymentProcessing;
