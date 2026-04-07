const axios = require('axios');

(async () => {
    try {
        const payload = {
            fullName: "Test User",
            email: "test" + Date.now() + "@test.com",
            phone: Date.now().toString().slice(0, 10),
            password: "password123",
            addresses: [{
                addressId: `addr-${Date.now()}`,
                houseNo: "1-72",
                street: "jk colony",
                fullAddress: "1-72, jk colony",
                city: "khammam",
                state: "telangana",
                pincode: "474015",
                type: "Home",
                isDefault: true
            }]
        };
        const res = await axios.post('http://localhost:4005/api/user/register', payload);
        console.log(JSON.stringify(res.data.user.addresses, null, 2));
    } catch(err) {
        console.error(err.response ? err.response.data : err.message);
    }
})();
