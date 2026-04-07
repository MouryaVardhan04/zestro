import { createContext, useEffect, useState } from "react";
import { food_list, menu_list } from "../assets/assets";
import axios from "axios";
export const StoreContext = createContext(null);

const LOCATION_KEY = "client_locations_v1";
const EXTRA_LOCATION_KEY = "client_extra_locations_v1";
const defaultLocations = {
    Home: { type: "Home", addressType: "Home", fullName: "", phone: "", fullAddress: "", houseNo: "", street: "", landmark: "", city: "", district: "", state: "", country: "India", pincode: "", latitude: "", longitude: "", location: undefined },
    Work: { type: "Work", addressType: "Work", fullName: "", phone: "", fullAddress: "", houseNo: "", street: "", landmark: "", city: "", district: "", state: "", country: "India", pincode: "", latitude: "", longitude: "", location: undefined },
    Other: { type: "Other", addressType: "Other", fullName: "", phone: "", fullAddress: "", houseNo: "", street: "", landmark: "", city: "", district: "", state: "", country: "India", pincode: "", latitude: "", longitude: "", location: undefined }
};

const resolveLocationPayload = (value = {}) => {
    const existingLongitude = Number(value?.location?.coordinates?.[0]);
    const existingLatitude = Number(value?.location?.coordinates?.[1]);
    const formLatitude = Number(value?.latitude);
    const formLongitude = Number(value?.longitude);

    const latitude = Number.isFinite(formLatitude) ? formLatitude : existingLatitude;
    const longitude = Number.isFinite(formLongitude) ? formLongitude : existingLongitude;

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return undefined;

    return {
        type: "Point",
        coordinates: [longitude, latitude]
    };
};

const getAddressCompleteness = (address = {}) => {
    const fields = [
        address?.houseNo,
        address?.street,
        address?.fullAddress,
        address?.landmark,
        address?.city,
        address?.district,
        address?.state,
        address?.pincode,
        address?.country
    ];
    return fields.reduce((count, field) => count + (String(field || "").trim() ? 1 : 0), 0);
};

const StoreContextProvider = (props) => {

    const url = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4005'
    const [food_list, setFoodList] = useState([]);
    const [cartItems, setCartItems] = useState({});
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState({ restaurants: [], foodItems: [] });
    const [recommendations, setRecommendations] = useState([]);
    const [token, setToken] = useState("")
    const [locations, setLocations] = useState(defaultLocations);
    const [extraLocations, setExtraLocations] = useState([]);
    const [selectedLocationType, setSelectedLocationType] = useState("Home");
    const [selectedLocationKey, setSelectedLocationKey] = useState("base:Home");
    const currency = "₹";
    const deliveryCharge = 50;

    const resetAuthState = () => {
        localStorage.removeItem("token");
        setToken("");
        setCartItems({});
    }

    const buildAddressPayload = (baseState, extraState, defaultKey) => {
        const rows = [];
        ["Home", "Work", "Other"].forEach((type) => {
            const item = baseState?.[type];
            if (!item?.fullAddress && !item?.houseNo && !item?.street) return;
            rows.push({
                addressId: `base-${type.toLowerCase()}`,
                type,
                addressType: type,
                fullName: String(item.fullName || ""),
                phone: String(item.phone || ""),
                houseNo: String(item.houseNo || ""),
                street: String(item.street || ""),
                fullAddress: String(item.fullAddress || ""),
                landmark: String(item.landmark || ""),
                city: String(item.city || ""),
                district: String(item.district || ""),
                state: String(item.state || ""),
                country: String(item.country || "India"),
                pincode: String(item.pincode || ""),
                latitude: String(item.latitude || ""),
                longitude: String(item.longitude || ""),
                ...(resolveLocationPayload(item) ? { location: resolveLocationPayload(item) } : {}),
                isDefault: defaultKey === `base:${type}`
            });
        });

        (extraState || []).forEach((item) => {
            if (!item?.fullAddress && !item?.houseNo && !item?.street) return;
            rows.push({
                addressId: String(item.id),
                type: item.type,
                addressType: item.type,
                fullName: String(item.fullName || ""),
                phone: String(item.phone || ""),
                houseNo: String(item.houseNo || ""),
                street: String(item.street || ""),
                fullAddress: String(item.fullAddress || ""),
                landmark: String(item.landmark || ""),
                city: String(item.city || ""),
                district: String(item.district || ""),
                state: String(item.state || ""),
                country: String(item.country || "India"),
                pincode: String(item.pincode || ""),
                latitude: String(item.latitude || ""),
                longitude: String(item.longitude || ""),
                ...(resolveLocationPayload(item) ? { location: resolveLocationPayload(item) } : {}),
                isDefault: defaultKey === `extra:${item.id}`
            });
        });

        if (rows.length > 0 && !rows.some((item) => item.isDefault)) {
            rows[0].isDefault = true;
        }

        return rows;
    }

    const syncAddressesToServer = async (baseState, extraState, defaultKey) => {
        if (!token) return;
        try {
            const addresses = buildAddressPayload(baseState, extraState, defaultKey);
            await axios.put(url + "/api/user/addresses", { addresses }, { headers: { token } });
        } catch (error) {
            console.error("Address sync failed:", error?.message);
        }
    }

    const hydrateLocationsFromAddresses = (addresses = []) => {
        if (!Array.isArray(addresses) || addresses.length === 0) return;

        const nextBase = {
            Home: { ...defaultLocations.Home },
            Work: { ...defaultLocations.Work },
            Other: { ...defaultLocations.Other }
        };
        const nextExtra = [];

        ["Home", "Work", "Other"].forEach((type) => {
            const typed = addresses
                .filter((a) => (a?.type || a?.addressType) === type && (a?.fullAddress || a?.houseNo || a?.street))
                .sort((a, b) => getAddressCompleteness(b) - getAddressCompleteness(a));
            if (typed.length > 0) {
                nextBase[type] = {
                    ...defaultLocations[type],
                    ...typed[0],
                    type,
                    addressType: type,
                    fullName: String(typed[0]?.fullName || "").trim(),
                    phone: String(typed[0]?.phone || "").trim(),
                    fullAddress: String(typed[0]?.fullAddress || [typed[0]?.houseNo, typed[0]?.street].filter(Boolean).join(", ") || "").trim(),
                    houseNo: String(typed[0]?.houseNo || "").trim(),
                    street: String(typed[0]?.street || "").trim(),
                    city: String(typed[0]?.city || "").trim(),
                    district: String(typed[0]?.district || "").trim(),
                    state: String(typed[0]?.state || "").trim(),
                    country: String(typed[0]?.country || "India").trim(),
                    pincode: String(typed[0]?.pincode || "").trim(),
                    latitude: Number.isFinite(Number(typed[0]?.location?.coordinates?.[1])) ? String(Number(typed[0]?.location?.coordinates?.[1])) : "",
                    longitude: Number.isFinite(Number(typed[0]?.location?.coordinates?.[0])) ? String(Number(typed[0]?.location?.coordinates?.[0])) : "",
                    location: typed[0]?.location
                };
            }
            if (typed.length > 1) {
                typed.slice(1).forEach((a) => {
                    nextExtra.push({
                        id: String(a.addressId || `extra-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`),
                        type,
                        fullName: String(a.fullName || "").trim(),
                        phone: String(a.phone || "").trim(),
                        fullAddress: String(a.fullAddress || [a?.houseNo, a?.street].filter(Boolean).join(", ") || "").trim(),
                        houseNo: String(a.houseNo || "").trim(),
                        street: String(a.street || "").trim(),
                        landmark: String(a.landmark || ""),
                        city: String(a.city || ""),
                        district: String(a.district || ""),
                        state: String(a.state || ""),
                        country: String(a.country || "India"),
                        pincode: String(a.pincode || ""),
                        latitude: Number.isFinite(Number(a?.location?.coordinates?.[1])) ? String(Number(a?.location?.coordinates?.[1])) : "",
                        longitude: Number.isFinite(Number(a?.location?.coordinates?.[0])) ? String(Number(a?.location?.coordinates?.[0])) : "",
                        location: a?.location
                    });
                });
            }
        });

        setLocations(nextBase);
        setExtraLocations(nextExtra);
        localStorage.setItem(LOCATION_KEY, JSON.stringify(nextBase));
        localStorage.setItem(EXTRA_LOCATION_KEY, JSON.stringify(nextExtra));

        const defaultAddress = addresses.find((a) => a?.isDefault && (a?.fullAddress || a?.houseNo || a?.street)) || addresses.find((a) => a?.fullAddress || a?.houseNo || a?.street);
        const defaultType = defaultAddress?.type || defaultAddress?.addressType;
        const defaultFullAddress = String(defaultAddress?.fullAddress || [defaultAddress?.houseNo, defaultAddress?.street].filter(Boolean).join(", ") || "").trim();
        if (defaultType && ["Home", "Work", "Other"].includes(defaultType)) {
            const baseMatch = nextBase[defaultType];
            if (baseMatch?.fullAddress === defaultFullAddress) {
                setSelectedLocationType(defaultType);
                setSelectedLocationKey(`base:${defaultType}`);
            } else {
                const extraMatch = nextExtra.find((e) => e.type === defaultType && e.fullAddress === defaultFullAddress);
                if (extraMatch) {
                    setSelectedLocationType(defaultType);
                    setSelectedLocationKey(`extra:${extraMatch.id}`);
                }
            }
        }
    }

    const addToCart = async (itemId) => {
        if (!cartItems?.[itemId]) {
            setCartItems((prev = {}) => ({ ...prev, [itemId]: 1 }));
        }
        else {
            setCartItems((prev = {}) => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
        }
        if (token) {
            await axios.post(url + "/api/cart/add", { itemId }, { headers: { token } });
        }
    }

    const removeFromCart = async (itemId) => {
        setCartItems((prev = {}) => ({ ...prev, [itemId]: Math.max((prev[itemId] || 0) - 1, 0) }))
        if (token) {
            await axios.post(url + "/api/cart/remove", { itemId }, { headers: { token } });
        }
    }

    const getTotalCartAmount = () => {
        let totalAmount = 0;
        const safeCartItems = cartItems && typeof cartItems === "object" ? cartItems : {};
        for (const item in safeCartItems) {
            try {
              if (safeCartItems[item] > 0) {
                let itemInfo = food_list.find((product) => product._id === item);
                if (itemInfo) {
                    totalAmount += itemInfo.price * safeCartItems[item];
                }
            }  
            } catch (error) {
                
            }
            
        }
        return totalAmount;
    }

    const fetchFoodList = async () => {
        try {
            const response = await axios.get(url + "/api/food/list");
            setFoodList(response.data.data)
        } catch (error) {
            console.error("Food list fetch failed:", error?.message)
            setFoodList(food_list)
        }
    }

    const loadCartData = async (token) => {
        try {
            const response = await axios.post(url + "/api/cart/get", {}, { headers: token });
            if (response?.data?.success && response?.data?.cartData && typeof response.data.cartData === "object") {
                setCartItems(response.data.cartData);
                return;
            }

            if (!response?.data?.success && /user not found/i.test(String(response?.data?.message || ""))) {
                resetAuthState();
                return;
            }

            setCartItems({});
        } catch (error) {
            console.error("Cart load failed:", error?.message)
            setCartItems({});
        }
    }

    const loadUserProfile = async (headerToken) => {
        try {
            const response = await axios.get(url + "/api/user/profile", { headers: headerToken });
            if (response?.data?.success) {
                hydrateLocationsFromAddresses(response?.data?.user?.addresses || []);
            }
        } catch (error) {
            console.error("User profile load failed:", error?.message);
        }
    }

    const fetchRecommendations = async (customToken) => {
        if (!customToken) return;
        try {
            const response = await axios.get(url + "/api/food/recommendations", { headers: { token: customToken } });
            if (response?.data?.success) {
                setRecommendations(response.data.data);
            }
        } catch (error) {
            console.error("Recommendations fetch failed:", error?.message);
        }
    }

    useEffect(() => {
        async function loadData() {
            await fetchFoodList();
            if (localStorage.getItem("token")) {
                const currentToken = localStorage.getItem("token");
                setToken(currentToken)
                await loadCartData({ token: currentToken })
                await loadUserProfile({ token: currentToken })
                await fetchRecommendations(currentToken)
            }
        }
        loadData()
    }, [])

    useEffect(() => {
        try {
            const cached = localStorage.getItem(LOCATION_KEY);
            if (!cached) return;
            const parsed = JSON.parse(cached);
            const normalize = (value, type) => {
                if (!value) return { ...defaultLocations[type] };
                if (typeof value === "string") return { ...defaultLocations[type], type, addressType: type, fullAddress: value };
                return { ...defaultLocations[type], ...value, type, addressType: type };
            };
            setLocations({
                Home: normalize(parsed?.Home, "Home"),
                Work: normalize(parsed?.Work, "Work"),
                Other: normalize(parsed?.Other, "Other")
            });
        } catch {
            setLocations(defaultLocations);
        }
    }, []);

    useEffect(() => {
        try {
            const cachedExtra = localStorage.getItem(EXTRA_LOCATION_KEY);
            if (!cachedExtra) return;
            const parsed = JSON.parse(cachedExtra);
            if (Array.isArray(parsed)) {
                setExtraLocations(parsed.filter((item) => item && item.id && item.type && item.fullAddress).map((item) => ({
                    ...item,
                    fullName: item.fullName || "",
                    phone: item.phone || "",
                    houseNo: item.houseNo || "",
                    street: item.street || "",
                    landmark: item.landmark || "",
                    city: item.city || "",
                    district: item.district || "",
                    state: item.state || "",
                    country: item.country || "India",
                    pincode: item.pincode || "",
                    latitude: item.latitude || "",
                    longitude: item.longitude || "",
                    location: item.location
                })));
            }
        } catch {
            setExtraLocations([]);
        }
    }, []);

    const saveLocation = (type, addressPayload) => {
        if (!["Home", "Work", "Other"].includes(type)) return;
        const payload = typeof addressPayload === "string"
            ? { fullAddress: String(addressPayload || "").trim() }
            : (addressPayload || {});
        setLocations((prev) => {
            const next = {
                ...prev,
                [type]: {
                    ...defaultLocations[type],
                    ...(prev?.[type] || {}),
                    ...payload,
                    type,
                    addressType: type,
                    fullAddress: String(payload?.fullAddress || "").trim()
                }
            };
            localStorage.setItem(LOCATION_KEY, JSON.stringify(next));
            return next;
        });
        setSelectedLocationType(type);
        setSelectedLocationKey(`base:${type}`);
        syncAddressesToServer({
            ...locations,
            [type]: {
                ...defaultLocations[type],
                ...(locations?.[type] || {}),
                ...payload,
                type,
                addressType: type,
                fullAddress: String(payload?.fullAddress || "").trim()
            }
        }, extraLocations, `base:${type}`);
    }

    const addExtraLocation = (type, addressPayload) => {
        if (!["Home", "Work", "Other"].includes(type)) return;
        const payload = typeof addressPayload === "string"
            ? { fullAddress: String(addressPayload || "").trim() }
            : (addressPayload || {});
        const nextItem = {
            id: `extra-${Date.now()}`,
            type,
            addressType: type,
            fullName: String(payload?.fullName || "").trim(),
            phone: String(payload?.phone || "").trim(),
            fullAddress: String(payload?.fullAddress || "").trim(),
            houseNo: String(payload?.houseNo || "").trim(),
            street: String(payload?.street || "").trim(),
            landmark: String(payload?.landmark || "").trim(),
            city: String(payload?.city || "").trim(),
            district: String(payload?.district || "").trim(),
            state: String(payload?.state || "").trim(),
            country: String(payload?.country || "India").trim(),
            pincode: String(payload?.pincode || "").trim(),
            latitude: String(payload?.latitude || "").trim(),
            longitude: String(payload?.longitude || "").trim(),
            ...(resolveLocationPayload(payload) ? { location: resolveLocationPayload(payload) } : {})
        };
        if (!nextItem.fullAddress && !nextItem.houseNo && !nextItem.street) return;

        setExtraLocations((prev) => {
            const next = [...prev, nextItem];
            localStorage.setItem(EXTRA_LOCATION_KEY, JSON.stringify(next));
            return next;
        });
        setSelectedLocationType(type);
        setSelectedLocationKey(`extra:${nextItem.id}`);
        syncAddressesToServer(locations, [...extraLocations, nextItem], `extra:${nextItem.id}`);
    }

    const updateExtraLocation = (id, addressPayload) => {
        if (!id) return;
        const payload = typeof addressPayload === "string"
            ? { fullAddress: String(addressPayload || "").trim() }
            : (addressPayload || {});
        setExtraLocations((prev) => {
            const next = prev.map((item) => item.id === id ? {
                ...item,
                ...payload,
                fullAddress: String(payload?.fullAddress || "").trim()
            } : item);
            localStorage.setItem(EXTRA_LOCATION_KEY, JSON.stringify(next));
            return next;
        });
        syncAddressesToServer(
            locations,
            extraLocations.map((item) => item.id === id ? {
                ...item,
                ...payload,
                fullAddress: String(payload?.fullAddress || "").trim()
            } : item),
            selectedLocationKey
        );
    }

    const deleteLocationByKey = (key) => {
        if (!key) return;

        if (String(key).startsWith("base:")) {
            const type = String(key).replace("base:", "");
            if (!["Home", "Work", "Other"].includes(type)) return;

            setLocations((prev) => {
                const next = {
                    ...prev,
                    [type]: { ...defaultLocations[type] }
                };
                localStorage.setItem(LOCATION_KEY, JSON.stringify(next));
                return next;
            });

            setSelectedLocationType("Home");
            setSelectedLocationKey("base:Home");
            syncAddressesToServer({
                ...locations,
                [type]: { ...defaultLocations[type] }
            }, extraLocations, "base:Home");
            return;
        }

        if (String(key).startsWith("extra:")) {
            const id = String(key).replace("extra:", "");
            setExtraLocations((prev) => {
                const next = prev.filter((item) => item.id !== id);
                localStorage.setItem(EXTRA_LOCATION_KEY, JSON.stringify(next));
                return next;
            });

            setSelectedLocationType("Home");
            setSelectedLocationKey("base:Home");
            syncAddressesToServer(locations, extraLocations.filter((item) => item.id !== id), "base:Home");
        }
    }

    const selectLocationByKey = (key) => {
        setSelectedLocationKey(key);
        if (String(key).startsWith("base:")) {
            const type = String(key).replace("base:", "");
            if (["Home", "Work", "Other"].includes(type)) {
                setSelectedLocationType(type);
                syncAddressesToServer(locations, extraLocations, key);
            }
            return;
        }

        if (String(key).startsWith("extra:")) {
            const id = String(key).replace("extra:", "");
            const matched = extraLocations.find((item) => item.id === id);
            if (matched) {
                setSelectedLocationType(matched.type);
                syncAddressesToServer(locations, extraLocations, key);
            }
        }
    }

    const baseLocations = ["Home", "Work", "Other"].map((type) => ({
        key: `base:${type}`,
        type,
        fullName: locations?.[type]?.fullName || "",
        phone: locations?.[type]?.phone || "",
        fullAddress: locations?.[type]?.fullAddress || "",
        houseNo: locations?.[type]?.houseNo || "",
        street: locations?.[type]?.street || "",
        landmark: locations?.[type]?.landmark || "",
        city: locations?.[type]?.city || "",
        district: locations?.[type]?.district || "",
        state: locations?.[type]?.state || "",
        country: locations?.[type]?.country || "India",
        pincode: locations?.[type]?.pincode || "",
        latitude: locations?.[type]?.latitude || "",
        longitude: locations?.[type]?.longitude || "",
        location: locations?.[type]?.location
    })).filter((item) => item.fullAddress || item.houseNo || item.street);

    const extraLocationRows = extraLocations.map((item) => ({
        key: `extra:${item.id}`,
        type: item.type,
        fullName: item.fullName || "",
        phone: item.phone || "",
        fullAddress: item.fullAddress,
        houseNo: item.houseNo || "",
        street: item.street || "",
        landmark: item.landmark || "",
        city: item.city || "",
        district: item.district || "",
        state: item.state || "",
        country: item.country || "India",
        pincode: item.pincode || "",
        latitude: item.latitude || "",
        longitude: item.longitude || "",
        location: item.location,
        id: item.id
    }));

    const allSavedLocations = [...baseLocations, ...extraLocationRows];

    const selectedExtraId = selectedLocationKey.startsWith("extra:")
        ? selectedLocationKey.replace("extra:", "")
        : "";

    const selectedExtraLocation = selectedExtraId ? extraLocations.find((item) => item.id === selectedExtraId) : null;
    const selectedBaseLocation = locations?.[selectedLocationType] || null;

    const selectedLocationCity = String(
        selectedExtraLocation?.city ||
        selectedExtraLocation?.district ||
        selectedBaseLocation?.city ||
        selectedBaseLocation?.district ||
        ""
    ).trim();

    const selectedExtraLine = String(selectedExtraLocation?.fullAddress || [selectedExtraLocation?.houseNo, selectedExtraLocation?.street].filter(Boolean).join(", ") || "").trim();
    const selectedBaseLine = String(selectedBaseLocation?.fullAddress || [selectedBaseLocation?.houseNo, selectedBaseLocation?.street].filter(Boolean).join(", ") || "").trim();
    const currentLocation = selectedExtraLine || selectedBaseLine || "Select location";

    const contextValue = {
        url,
        food_list,
        menu_list,
        cartItems,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        token,
        setToken,
        loadCartData,
        setCartItems,
        currency,
        deliveryCharge,
        locations,
        selectedLocationType,
        setSelectedLocationType,
        saveLocation,
        addExtraLocation,
        updateExtraLocation,
        allSavedLocations,
        selectedLocationKey,
        selectLocationByKey,
        currentLocation,
        selectedExtraId,
        selectedLocationCity,
        hydrateLocationsFromAddresses,
        loadUserProfile,
        deleteLocationByKey,
        searchQuery,
        setSearchQuery,
        searchResults,
        setSearchResults,
        recommendations,
        setRecommendations
    };

    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    )

}

export default StoreContextProvider;