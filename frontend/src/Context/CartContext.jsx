import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = JSON.parse(
        localStorage.getItem("club7_cart") || "[]"
      );

      return Array.isArray(savedCart) ? savedCart : [];
    } catch {
      return [];
    }
  });

  // Save cart whenever items change
  useEffect(() => {
    localStorage.setItem(
      "club7_cart",
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  // Add jersey to cart
  function addToCart(product, size) {
    if (!size || product.stock <= 0) return;

    setCartItems((previous) => {
      const totalQuantity = previous
        .filter((item) => item.productId === product._id)
        .reduce((sum, item) => sum + item.quantity, 0);

      if (totalQuantity >= product.stock) {
        return previous;
      }

      const existingItem = previous.find(
        (item) =>
          item.productId === product._id &&
          item.size === size
      );

      if (existingItem) {
        return previous.map((item) =>
          item.productId === product._id &&
          item.size === size
            ? {
                ...item,
                quantity: item.quantity + 1,
                price: product.price,
                stock: product.stock,
              }
            : item
        );
      }

      return [
        ...previous,
        {
          productId: product._id,
          name: product.name,
          team: product.team,
          image: product.image,
          price: product.price,
          stock: product.stock,
          size: size,
          quantity: 1,
        },
      ];
    });
  }

  // Increase quantity
  function increaseQuantity(productId, size) {
    setCartItems((previous) => {
      const selectedItem = previous.find(
        (item) =>
          item.productId === productId &&
          item.size === size
      );

      if (!selectedItem) return previous;

      const totalQuantity = previous
        .filter((item) => item.productId === productId)
        .reduce((sum, item) => sum + item.quantity, 0);

      if (totalQuantity >= selectedItem.stock) {
        return previous;
      }

      return previous.map((item) =>
        item.productId === productId &&
        item.size === size
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    });
  }

  // Decrease quantity
  function decreaseQuantity(productId, size) {
    setCartItems((previous) =>
      previous.map((item) =>
        item.productId === productId &&
        item.size === size
          ? {
              ...item,
              quantity: Math.max(1, item.quantity - 1),
            }
          : item
      )
    );
  }

  // Remove jersey
  function removeFromCart(productId, size) {
    setCartItems((previous) =>
      previous.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.size === size
          )
      )
    );
  }

  // Remove all cart items
  function clearCart() {
    setCartItems([]);
  }

  // Total number of items
  const cartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  // Total cart price
  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}