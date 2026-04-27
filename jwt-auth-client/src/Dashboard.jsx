import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthContext.jsx";
import api, { setAccessToken } from "./api";

export default function Dashboard() {
  const { setToken } =
    useContext(AuthContext);
  const navigate =
    useNavigate();
  const [products, setProducts] =
    useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] =
    useState(false);

  const loadProducts = async () => {
    setIsLoading(true);
    setError("");

    try {
      const res = await api.get("/products");
      setProducts(res.data.products);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load products"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post("/logout");
    } finally {
      setAccessToken(null);
      setToken(null);
      navigate("/", {
        replace: true
      });
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <h1>Dashboard</h1>
          <div className="dashboard-actions">
            <button
              className="secondary-button"
              onClick={loadProducts}
            >
              View Products
            </button>
            <button onClick={logout}>
              Logout
            </button>
          </div>
        </div>
        {isLoading && (
          <p className="dashboard-message">
            Loading products...
          </p>
        )}
        {error && (
          <p className="dashboard-error">
            {error}
          </p>
        )}
      {products.length > 0 && (
        <ul className="product-list">
          {products.map((product) => (
            <li
              key={product.id}
              className="product-item"
            >
              <span className="product-name">
                {product.name}
              </span>
              <span className="product-price">
                ${product.price}
              </span>
            </li>
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}
