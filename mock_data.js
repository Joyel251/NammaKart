(function(){
	window.mockData = {
		artisans: [
			{ id: 'artisan_asha', name: 'Asha Devi', skill: 'Handloom Weaving', avatar: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=200&h=200&fit=crop', location: 'Madurai, IN' },
			{ id: 'artisan_kumar', name: 'Kumar', skill: 'Pottery', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop', location: 'Pondicherry, IN' },
			{ id: 'artisan_maya', name: 'Maya', skill: 'Natural Dyeing', avatar: 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=200&h=200&fit=crop', location: 'Coimbatore, IN' },
		],
		products: [
			{ id: 'p1', artisan_id: 'artisan_asha', title: 'Handwoven Scarf', price: 899, image: 'https://images.unsplash.com/photo-1585386959984-a41552231658?w=600&h=400&fit=crop' },
			{ id: 'p2', artisan_id: 'artisan_kumar', title: 'Clay Pot Set', price: 1299, image: 'https://images.unsplash.com/photo-1505575972945-280ebd76ad41?w=600&h=400&fit=crop' },
			{ id: 'p3', artisan_id: 'artisan_maya', title: 'Indigo Dyed Shawl', price: 1499, image: 'https://images.unsplash.com/photo-1503342217505-b0a15cf70489?w=600&h=400&fit=crop' },
			{ id: 'p4', artisan_id: 'artisan_asha', title: 'Cotton Table Runner', price: 999, image: 'https://images.unsplash.com/photo-1542219550-37153d387c56?w=600&h=400&fit=crop' },
			{ id: 'p5', artisan_id: 'artisan_kumar', title: 'Glazed Vase', price: 1899, image: 'https://images.unsplash.com/photo-1523419409543-2f3ec1f50f09?w=600&h=400&fit=crop' },
			{ id: 'p6', artisan_id: 'artisan_maya', title: 'Hand-dyed Tote Bag', price: 799, image: 'https://images.unsplash.com/photo-1520975661595-6453be3f7070?w=600&h=400&fit=crop' },
			{ id: 'p7', artisan_id: 'artisan_asha', title: 'Wool Throw Blanket', price: 2199, image: 'https://images.unsplash.com/photo-1534237710431-e2fc698436d0?w=600&h=400&fit=crop' },
			{ id: 'p8', artisan_id: 'artisan_kumar', title: 'Tea Cup Set', price: 999, image: 'https://images.unsplash.com/photo-1490818387583-1baba5e638af?w=600&h=400&fit=crop' },
			{ id: 'p9', artisan_id: 'artisan_maya', title: 'Indigo Cushion Cover', price: 699, image: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?w=600&h=400&fit=crop' },
			{ id: 'p10', artisan_id: 'artisan_asha', title: 'Handloom Table Cloth', price: 1699, image: 'https://images.unsplash.com/photo-1544798266-1b3e8b3f4af9?w=600&h=400&fit=crop' },
			{ id: 'p11', artisan_id: 'artisan_kumar', title: 'Terracotta Planter', price: 599, image: 'https://images.unsplash.com/photo-1475778057357-d35f37fa89ae?w=600&h=400&fit=crop' },
			{ id: 'p12', artisan_id: 'artisan_maya', title: 'Dyed Silk Stole', price: 1299, image: 'https://images.unsplash.com/photo-1519689680058-c88e0b1e0f25?w=600&h=400&fit=crop' },
		],
		services: [
			{ id: 's1', artisan_id: 'artisan_asha', title: 'Custom Weaving (per meter)', price: 1200, image: 'https://images.unsplash.com/photo-1543363136-232c3f2b5b1a?w=600&h=400&fit=crop' },
			{ id: 's2', artisan_id: 'artisan_kumar', title: 'Pottery Workshop (day)', price: 2000, image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&h=400&fit=crop' },
			{ id: 's3', artisan_id: 'artisan_maya', title: 'Natural Dye Consultation', price: 1800, image: 'https://images.unsplash.com/photo-1520975922203-bbd62a44c3cc?w=600&h=400&fit=crop' },
		],
		courses: [
			{ id: 'c1', artisan_id: 'artisan_asha', title: 'Basics of Handloom', lessons: 8, price: 2499, image: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=600&h=400&fit=crop' },
			{ id: 'c2', artisan_id: 'artisan_kumar', title: 'Beginner Pottery', lessons: 10, price: 2999, image: 'https://images.unsplash.com/photo-1526948128573-703ee1aeb6fa?w=600&h=400&fit=crop' },
			{ id: 'c3', artisan_id: 'artisan_maya', title: 'Natural Indigo Dyeing', lessons: 6, price: 2799, image: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=600&h=400&fit=crop' },
		],
		messages: {
			toArtisan: [
				{ from: 'buyer_john', text: 'Is the scarf available in red?', when: '2h ago' },
			],
			toArtisanFromEnterprise: [
				{ from: 'enterprise_abc', text: 'Looking for 200 units of table runners by next month.', when: '1d ago' },
			],
			toEnterprise: [
				{ from: 'artisan_asha', text: 'Sharing our catalog for the bulk inquiry.', when: '3h ago' },
			],
			toBuyer: [
				{ from: 'artisan_asha', text: 'Thanks for your interest in our scarf!', when: '1h ago' },
				{ from: 'artisan_kumar', text: 'We can ship your clay set by next week.', when: '3h ago' }
			]
		}
	};

	window.mockUtils = {
		getProductsByArtisan(id){ return window.mockData.products.filter(p => p.artisan_id === id); },
		getServicesByArtisan(id){ return window.mockData.services.filter(s => s.artisan_id === id); },
		getCoursesByArtisan(id){ return window.mockData.courses.filter(c => c.artisan_id === id); },
		getArtisanById(id){ return window.mockData.artisans.find(a => a.id === id); }
	};
})();
