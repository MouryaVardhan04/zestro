import React, { useEffect, useMemo, useState } from 'react'
import './Add.css'
import { assets } from '../../assets/assets';
import { toast } from 'react-toastify';
import { http } from '../../services/http';
import { SERVICE_ROUTES } from '../../config/services';

const Add = () => {
    const [catalogs, setCatalogs] = useState([])
    const TAG_OPTIONS = ['Best Seller', 'Recommended', 'Chef Special', 'New Arrival', 'Popular', 'Spicy']

    const [image, setImage] = useState(false);
    const [data, setData] = useState({
        name: "",
        description: "",
        price: "",
        catalog: "",
        subCategory: "",
        category: "",
        discountPct: "",
        tags: [],
        veg: true,
        available: true
    });

    const subCategoryOptions = useMemo(() => {
        const selectedCatalog = catalogs.find((item) => item.categoryName === data.catalog)
        return selectedCatalog?.items || []
    }, [catalogs, data.catalog])

    const fetchCatalogs = async () => {
        try {
            const response = await http.get('/api/catalog/list')
            const items = response.data?.data || []
            setCatalogs(items)
            if (items.length) {
                const firstCategory = items[0].categoryName
                const firstItem = items[0].items?.[0] || ''
                setData((prev) => ({
                    ...prev,
                    catalog: prev.catalog || firstCategory,
                    subCategory: prev.subCategory || firstItem,
                    category: prev.category || firstCategory
                }))
            }
        } catch {
            toast.error('Unable to load food catalog')
        }
    }

    useEffect(() => {
        fetchCatalogs()
    }, [])

    const onSubmitHandler = async (event) => {
        event.preventDefault();

        if (!image) {
            toast.error('Image not selected');
            return null;
        }

        const formData = new FormData();
        const resolvedName = (data.name || '').trim() || data.subCategory || data.catalog || 'Menu Item'
        formData.append("name", resolvedName);
        formData.append("description", data.description);
        formData.append("price", Number(data.price));
        formData.append("catalog", data.catalog);
        formData.append("subCategory", data.subCategory);
        formData.append("category", data.category);
        formData.append("discountPct", Number(data.discountPct || 0));
        formData.append("tags", data.tags.join(', '));
        formData.append("veg", data.veg);
        formData.append("available", data.available);
        formData.append("image", image);
        const response = await http.post(`${SERVICE_ROUTES.menu}/restaurant/add`, formData);
        if (response.data.success) {
            toast.success(response.data.message)
            setData({
                name: "",
                description: "",
                price: "",
                catalog: data.catalog,
                subCategory: data.subCategory,
                category: data.category,
                discountPct: "",
                tags: [],
                veg: data.veg,
                available: data.available
            })
            setImage(false);
        }
        else {
            toast.error(response.data.message)
        }
    }

    const onChangeHandler = (event) => {
        const name = event.target.name;
        const value = event.target.value;

        if (name === 'catalog') {
            const selectedCatalog = catalogs.find((item) => item.categoryName === value)
            const nextSubCategory = selectedCatalog?.items?.[0] || ''
            setData((prev) => ({
                ...prev,
                catalog: value,
                subCategory: nextSubCategory,
                category: value
            }))
            return
        }

        if (name === 'subCategory') {
            setData((prev) => ({ ...prev, subCategory: value, category: prev.catalog }))
            return
        }

        setData(data => ({ ...data, [name]: value }))
    }

    const toggleTag = (tag) => {
        setData((prev) => ({
            ...prev,
            tags: prev.tags.includes(tag)
                ? prev.tags.filter((t) => t !== tag)
                : [...prev.tags, tag]
        }))
    }

    return (
        <div className='add'>
            <form className='flex-col' onSubmit={onSubmitHandler}>
                <div className='add-img-upload flex-col'>
                    <p>Upload image</p>
                    <input onChange={(e) => { setImage(e.target.files[0]); e.target.value = '' }} type="file" accept="image/*" id="image" hidden />
                    <label htmlFor="image">
                        <img src={!image ? assets.upload_area : URL.createObjectURL(image)} alt="" />
                    </label>
                </div>
                <div className='add-product-name flex-col'>
                    <p>Food category</p>
                    <select name='catalog' onChange={onChangeHandler} value={data.catalog} required>
                        {catalogs.map((item) => (
                            <option key={item._id || item.categoryName} value={item.categoryName}>{item.categoryName}</option>
                        ))}
                    </select>
                </div>
                <div className='add-product-name flex-col'>
                    <p>Sub category</p>
                    <select name='subCategory' onChange={onChangeHandler} value={data.subCategory} required>
                        {subCategoryOptions.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
                <div className='add-product-name flex-col'>
                    <p>Product name</p>
                    <input name='name' onChange={onChangeHandler} value={data.name} type="text" />
                </div>
                <div className='add-product-description flex-col'>
                    <p>Product description</p>
                    <textarea name='description' onChange={onChangeHandler} value={data.description} rows={6} required />
                </div>
                <div className='add-category-price'>
                    <div className='add-price flex-col'>
                        <p>Product price</p>
                        <input type="number" name='price' onChange={onChangeHandler} value={data.price} required min='0' />
                    </div>
                    <div className='add-category flex-col'>
                        <p>Discount %</p>
                        <input type="number" name='discountPct' onChange={onChangeHandler} value={data.discountPct} min='0' max='100' />
                    </div>
                </div>
                <div className='add-tags flex-col'>
                    <p>Tags</p>
                    <div className='tag-options'>
                        {TAG_OPTIONS.map((tag) => (
                            <label key={tag} className={`tag-pill ${data.tags.includes(tag) ? 'active' : ''}`}>
                                <input
                                    type='checkbox'
                                    checked={data.tags.includes(tag)}
                                    onChange={() => toggleTag(tag)}
                                />
                                {tag}
                            </label>
                        ))}
                    </div>
                </div>
                <div className='add-veg-nonveg flex-col'>
                    <p>Food Type</p>
                    <div className='veg-nonveg-options'>
                        <label className={`veg-option ${data.veg ? 'active' : ''}`}>
                            <input
                                type='radio'
                                name='veg'
                                checked={data.veg}
                                onChange={() => setData((prev) => ({ ...prev, veg: true }))}
                            />
                            <span className='veg-icon'>🟢</span>
                            Vegetarian
                        </label>
                        <label className={`nonveg-option ${!data.veg ? 'active' : ''}`}>
                            <input
                                type='radio'
                                name='veg'
                                checked={!data.veg}
                                onChange={() => setData((prev) => ({ ...prev, veg: false }))}
                            />
                            <span className='nonveg-icon'>🔴</span>
                            Non-Vegetarian
                        </label>
                    </div>
                </div>
                <label className='checkbox-row'>
                    <input type='checkbox' name='available' checked={data.available} onChange={(e) => setData((prev) => ({ ...prev, available: e.target.checked }))} />
                    Available for ordering
                </label>
                <button type='submit' className='add-btn' >ADD</button>
            </form>
        </div>
    )
}

export default Add
