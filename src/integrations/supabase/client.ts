import { apiFetch } from "@/lib/apiClient";

// ─── Reactive auth listener registry ───────────────────────────────────────
type AuthCallback = (event: string, session: any) => void;
const _authListeners: AuthCallback[] = [];

function _emitAuthChange(event: string, session: any) {
  _authListeners.forEach((cb) => cb(event, session));
}

// ─── Auth ──────────────────────────────────────────────────────────────────
const auth = {
  signInWithPassword: async ({ email, password }: any) => {
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('vogue_token', data.token);
      localStorage.setItem('vogue_user', JSON.stringify({ email: data.email, id: data.id, role: data.role }));
      const session = { access_token: data.token, user: { email: data.email, id: data.id } };
      _emitAuthChange('SIGNED_IN', session);
      return { data: { user: { email: data.email, id: data.id }, session }, error: null };
    } catch (error: any) {
      return { data: { user: null, session: null }, error };
    }
  },
  signUp: async ({ email, password, options }: any) => {
    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, fullName: options?.data?.full_name ?? '', role: options?.data?.role ?? 'Customer' }),
      });
      // Auto sign-in after registration
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('vogue_token', data.token);
      localStorage.setItem('vogue_user', JSON.stringify({ email: data.email, id: data.id, role: data.role }));
      const session = { access_token: data.token, user: { email: data.email, id: data.id } };
      _emitAuthChange('SIGNED_IN', session);
      return { data: { user: { email: data.email, id: data.id } }, error: null };
    } catch (error: any) {
      return { data: { user: null }, error };
    }
  },
  signOut: async () => {
    localStorage.removeItem('vogue_token');
    localStorage.removeItem('vogue_user');
    _emitAuthChange('SIGNED_OUT', null);
    return { error: null };
  },
  getSession: async () => {
    const token = localStorage.getItem('vogue_token');
    const userStr = localStorage.getItem('vogue_user');
    if (token && userStr) {
      const user = JSON.parse(userStr);
      return { data: { session: { access_token: token, user: { email: user.email, id: user.id ?? user.email } } }, error: null };
    }
    return { data: { session: null }, error: null };
  },
  getUser: async () => {
    const userStr = localStorage.getItem('vogue_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return { data: { user: { email: user.email, id: user.id ?? user.email } }, error: null };
    }
    return { data: { user: null }, error: null };
  },
  onAuthStateChange: (callback: AuthCallback) => {
    // Register listener for future events
    _authListeners.push(callback);
    // Immediately fire with current session state
    auth.getSession().then(({ data: { session } }) => {
      if (session) callback('SIGNED_IN', session);
    });
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            const idx = _authListeners.indexOf(callback);
            if (idx !== -1) _authListeners.splice(idx, 1);
          },
        },
      },
    };
  },
  resetPasswordForEmail: async (email: string, _options?: any) => {
    // Not supported with JWT backend - return success to avoid UI breakage
    console.log('Password reset requested for:', email, '(not supported in JWT mode)');
    return { error: null };
  },
};

// ─── Table helpers ─────────────────────────────────────────────────────────
// Maps Supabase-style table names to backend API route paths
const tableToPath: Record<string, string> = {
  products: '/products',
  categories: '/categories',
  cart_items: '/cart',
  orders: '/orders',
  order_items: '/orders',
  profiles: '/users/profile',
  user_roles: '/users/roles',
  addresses: '/users/addresses',
  brands: '/products/brands',
  reviews: '/products/reviews',
  notifications: '/users/notifications',
  wishlist_items: '/users/wishlist',
  users: '/users',
};

function getLocal(key: string) {
  try { return JSON.parse(localStorage.getItem('vogue_' + key) || '[]'); } catch { return []; }
}
function setLocal(key: string, data: any) {
  localStorage.setItem('vogue_' + key, JSON.stringify(data));
}

function getPath(table: string) {
  return tableToPath[table] ?? `/${table}`;
}

function transformProduct(p: any) {
  if (!p) return p;
  return {
    ...p,
    id: p.id.toString(),
    title: p.name,
    slug: p.slug,
    images: p.imageUrl ? [p.imageUrl] : [],
    featured: p.isFeatured,
    stock: p.stockQuantity,
    category_id: p.category,
    compare_at_price: p.compareAtPrice,
    review_count: p.reviewCount,
    // Add other fields that UI might expect but backend doesn't have yet
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function transformOrder(o: any) {
  if (!o) return o;
  const orderItems = (o.orderItems ?? o.order_items ?? []).map((item: any) => ({
    ...item,
    id: item.id?.toString() ?? Math.random().toString(),
    order_id: item.orderId?.toString() ?? o.id?.toString(),
    product_id: item.productId?.toString() ?? item.product_id?.toString(),
    unit_price: item.price ?? item.unitPrice ?? item.unit_price ?? 0,
    quantity: item.quantity ?? 1,
    product_title: item.productName ?? item.product_title ?? '',
    productName: item.productName ?? item.product_title ?? '',
    productImageUrl: item.productImageUrl ?? item.product_image ?? '',
  }));
  return {
    ...o,
    id: o.id?.toString(),
    // Map backend field names to frontend expected names
    total: o.total ?? o.totalAmount ?? 0,
    totalAmount: o.totalAmount ?? o.total ?? 0,
    created_at: o.created_at ?? o.orderDate ?? new Date().toISOString(),
    status: (o.status ?? 'received').toLowerCase(),
    user_id: o.userId ?? o.user_id ?? '',
    payment_method: o.paymentMethod ?? o.payment_method ?? null,
    payment_status: o.paymentStatus ?? o.payment_status ?? null,
    transaction_id: o.transactionId ?? o.transaction_id ?? null,
    order_items: orderItems,
    orderItems: orderItems,
  };
}

// Builder that makes API calls look like Supabase chaining
function buildQuery(table: string) {
  const path = getPath(table);
  let filters: Record<string, any> = {};
  let limitN: number | null = null;
  let orderCol: string | null = null;
  let selectCols = '*';
  let countMode: string | null = null;

  const self = {
    select: (cols = '*', options?: any) => {
      selectCols = cols;
      if (options?.count) countMode = options.count;
      return self;
    },
    eq: (col: string, val: any) => {
      filters[col] = val;
      return self;
    },
    in: (col: string, vals: any[]) => {
      filters[col + '__in'] = vals.join(',');
      return self;
    },
    gte: (col: string, val: any) => {
      filters[col + '__gte'] = val;
      return self;
    },
    lte: (col: string, val: any) => {
      filters[col + '__lte'] = val;
      return self;
    },
    ilike: (col: string, val: any) => {
      filters[col + '__ilike'] = val;
      return self;
    },
    order: (_col: string, _opts?: any) => {
      orderCol = _col;
      return self;
    },
    limit: (n: number) => {
      limitN = n;
      return self;
    },
    maybeSingle: async () => {
      try {
        // For single-record endpoints (profile, etc.) just fetch directly without qs params
        const isSingleEndpoint = path.includes('/profile') || path.includes('/me');
        const qs = isSingleEndpoint ? '' : new URLSearchParams(
          Object.fromEntries(Object.entries(filters).filter(([k]) => !k.includes('__')))
        ).toString();
        let data = await apiFetch(`${path}${qs ? '?' + qs : ''}`);
        if (!Array.isArray(data)) data = data ? [data] : [];
        
        let filtered = data;
        for (const [col, val] of Object.entries(filters)) {
          if (col.endsWith('__in')) {
            const actualCol = col.replace('__in', '');
            const vals = (val as string).split(',');
            filtered = filtered.filter((item: any) => vals.includes(item[actualCol]?.toString()));
          } else if (col.endsWith('__gte')) {
            const actualCol = col.replace('__gte', '');
            filtered = filtered.filter((item: any) => item[actualCol] >= val);
          } else if (col.endsWith('__lte')) {
             const actualCol = col.replace('__lte', '');
             filtered = filtered.filter((item: any) => item[actualCol] <= val);
          } else if (col.endsWith('__ilike')) {
             const actualCol = col.replace('__ilike', '');
             const term = (val as string).replace(/%/g, '').toLowerCase();
             filtered = filtered.filter((item: any) => {
                const text = item[actualCol === 'title' ? 'name' : actualCol];
                return text?.toString().toLowerCase().includes(term);
             });
          } else {
            // Map snake_case filter to PascalCase or transformProduct mapped keys
            const itemVal = (item: any) => {
               if (col === 'active') return true; // mock it
               if (col === 'featured') return item.isFeatured;
               if (col === 'slug') return item.slug;
               if (col === 'category_id') return item.category;
               return item[col];
            };
            filtered = filtered.filter((item: any) => itemVal(item) == val);
          }
        }

        let result = filtered[0] ?? null;
        if (table === 'products' && result) result = transformProduct(result);
        if (table === 'orders' && result) result = transformOrder(result);
        return { data: result, error: null };
      } catch (error) {
        return { data: null, error };
      }
    },
    single: async () => {
      return self.maybeSingle();
    },
    then: async (resolve: any) => {
      try {
        const qs = new URLSearchParams(filters as any).toString();
        let data = await apiFetch(`${path}${qs ? '?' + qs : ''}`);
        if (!Array.isArray(data)) data = data ? [data] : [];
        
        // Local filtering fallback
        if (table === 'cart_items') {
          // Special mapping for cart items which have a flat Dto from backend
          let filtered = data;
          for (const [col, val] of Object.entries(filters)) {
            if (col === 'user_id') continue; // Backend uses session, ignore user_id
            filtered = filtered.filter((item: any) => item[col] == val);
          }
          filtered = filtered.map((c: any) => ({
             id: c.productId.toString(), // cart item id = product id
             quantity: c.quantity,
             product_id: c.productId.toString(),
             user_id: filters['user_id'] || 'session',
             product: {
               id: c.productId.toString(),
               slug: c.productName?.toLowerCase().replace(/ /g, '-') ?? '',
               title: c.productName,
               price: c.price,
               images: c.imageUrl ? [c.imageUrl] : [],
               stock: 100, // mock
               rating: 5
             }
          }));
          resolve({ data: filtered, error: null });
          return;
        }

        if (table === 'categories') {
          data = data.map((c: any) => ({ ...c, image_url: c.imageUrl }));
        }

        let filtered = data;
        for (const [col, val] of Object.entries(filters)) {
          if (col.endsWith('__in')) {
            const actualCol = col.replace('__in', '');
            const vals = (val as string).split(',');
            filtered = filtered.filter((item: any) => vals.includes(item[actualCol]?.toString()));
          } else if (col.endsWith('__gte')) {
            const actualCol = col.replace('__gte', '');
            filtered = filtered.filter((item: any) => item[actualCol] >= val);
          } else if (col.endsWith('__lte')) {
             const actualCol = col.replace('__lte', '');
             filtered = filtered.filter((item: any) => item[actualCol] <= val);
          } else if (col.endsWith('__ilike')) {
             const actualCol = col.replace('__ilike', '');
             const term = (val as string).replace(/%/g, '').toLowerCase();
             filtered = filtered.filter((item: any) => {
                const text = item[actualCol === 'title' ? 'name' : actualCol];
                return text?.toString().toLowerCase().includes(term);
             });
          } else {
            const itemVal = (item: any) => {
               if (col === 'active') return true; // mock it
               if (col === 'featured') return item.isFeatured;
               if (col === 'slug') return item.slug;
               if (col === 'category_id') {
                  if (val == 1) return "Women's Fashion";
                  if (val == 2) return "Men's Fashion";
                  if (val == 3) return "Accessories";
                  return item.category;
               }
               if (col === 'brand_id') return item.brand; // map brand_id to brand
               if (col === 'user_id') return item.userId || item.user_id;
               return item[col];
            };
            filtered = filtered.filter((item: any) => itemVal(item) == val);
          }
        }

        if (table === 'products') filtered = filtered.map(transformProduct);
        if (table === 'orders') filtered = filtered.map(transformOrder);
        if (limitN !== null) filtered = filtered.slice(0, limitN);
        
        if (countMode) {
          resolve({ data: filtered, error: null, count: filtered.length });
        } else {
          resolve({ data: filtered, error: null });
        }
      } catch (error) {
        resolve({ data: null, error });
      }
    },
  };
  return self;
}

function buildLocalQuery(table: string) {
  let filters: Record<string, any> = {};
  let limitN: number | null = null;
  let countMode: string | null = null;
  let selectCols = '*';

  const self = {
    select: (cols = '*', options?: any) => {
      selectCols = cols;
      if (options?.count) countMode = options.count;
      return self;
    },
    eq: (col: string, val: any) => { filters[col] = val; return self; },
    in: (col: string, vals: any[]) => { filters[col + '__in'] = vals.join(','); return self; },
    gte: (col: string, val: any) => { filters[col + '__gte'] = val; return self; },
    lte: (col: string, val: any) => { filters[col + '__lte'] = val; return self; },
    ilike: (col: string, val: any) => { filters[col + '__ilike'] = val; return self; },
    order: (_col: string, _opts?: any) => { return self; },
    limit: (n: number) => { limitN = n; return self; },
    maybeSingle: async () => {
      return new Promise((resolve) => {
        self.then((res: any) => {
          resolve({ data: res.data?.[0] || null, error: res.error });
        });
      });
    },
    single: async () => self.maybeSingle(),
    then: async (resolve: any) => {
      try {
        let data = getLocal(table);
        
        for (const [col, val] of Object.entries(filters)) {
          if (col.endsWith('__in')) {
            const actualCol = col.replace('__in', '');
            const vals = (val as string).split(',');
            data = data.filter((item: any) => vals.includes(item[actualCol]?.toString()));
          } else {
            data = data.filter((item: any) => item[col] == val);
          }
        }
        
        if (selectCols.includes('product:products')) {
           const prods = await apiFetch('/products');
           const prodMap = new Map(prods.map((p: any) => [p.id.toString(), transformProduct(p)]));
           data = data.map((d: any) => ({ ...d, product: prodMap.get(d.product_id?.toString()) })).filter((d: any) => d.product);
        }
        
        if (selectCols.includes('order_items')) {
           const items = getLocal('order_items');
           data = data.map((d: any) => ({
             ...d,
             order_items: items.filter((item: any) => item.order_id === d.id)
           }));
        }

        if (limitN !== null) data = data.slice(0, limitN);
        
        if (countMode) {
          resolve({ data, error: null, count: data.length });
        } else {
          resolve({ data, error: null });
        }
      } catch (error) {
        resolve({ data: null, error });
      }
    }
  };
  return self;
}

// ─── Main mock Supabase object ────────────────────────────────────────────
export const supabase: any = {
  auth,

  from: (table: string) => {
    // Intercept localStorage tables
    if (['cart_items', 'wishlist_items', 'addresses', 'notifications'].includes(table)) {
      return {
        select: (cols = '*', options?: any) => buildLocalQuery(table).select(cols, options),
        insert: (values: any) => {
          let data = getLocal(table);
          const isArray = Array.isArray(values);
          const newItems = isArray ? values.map(v => ({ id: Math.random().toString(), ...v, created_at: new Date().toISOString() })) 
                                   : [{ id: Math.random().toString(), status: "received", ...values, created_at: new Date().toISOString() }];
          data.push(...newItems);
          setLocal(table, data);
          const resData = isArray ? newItems : newItems[0];
          const res = { data: resData, error: null };
          const chainable = Promise.resolve(res) as any;
          chainable.select = () => chainable;
          chainable.single = () => chainable;
          return chainable;
        },
        updateRole: async (id: string, role: string) => {
           await apiFetch(`/users/${id}/role`, { method: 'POST', body: JSON.stringify(role) });
           return { error: null };
        },
        update: (values: any) => ({
          eq: async (col: string, val: any) => {
            let data = getLocal(table);
            data = data.map((item: any) => item[col] == val ? { ...item, ...values } : item);
            setLocal(table, data);
            return { data: null, error: null };
          }
        }),
        delete: () => ({
          eq: async (col: string, val: any) => {
            let data = getLocal(table);
            data = data.filter((item: any) => item[col] != val);
            setLocal(table, data);
            return { error: null };
          }
        })
      };
    }

    const path = getPath(table);

    return {
      select: (cols = '*', options?: any) => buildQuery(table).select(cols, options),

      insert: (values: any) => {
        let chainable: any;
        const promise = (async () => {
          try {
            if (table === 'cart_items') {
               const data = await apiFetch('/cart/add', { method: 'POST', body: JSON.stringify({ productId: parseInt(values.product_id), quantity: values.quantity || 1 }) });
               return { data, error: null };
            }
            
            if (table === 'order_items') {
              console.log("📦 Mocking order_items insertion");
              return { data: values, error: null };
            }

            let body = values;
            if (table === 'orders') {
              const addr = values.shipping_address;
              const addrStr = typeof addr === 'string' ? addr : 
                              addr ? `${addr.line1 || ""}, ${addr.city || ""}, ${addr.country || ""}` : "";
              
              body = {
                totalAmount: values.total || values.total_amount || 0,
                fullName: values.full_name || addr?.full_name || "Customer",
                phone: values.phone || addr?.phone || "",
                shippingAddress: addrStr,
                paymentMethod: values.payment_method,
                paymentStatus: values.payment_status,
                transactionId: values.transaction_id,
                items: [] 
              };
              console.log("📦 Creating order with body:", body);
            }

            const data = await apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
            return { data, error: null };
          } catch (error: any) {
            console.error(`❌ Error inserting into ${table}:`, error);
            return { data: null, error: error?.message || "Insert failed" };
          }
        })();

        chainable = promise;
        chainable.select = () => chainable;
        chainable.single = () => chainable;
        return chainable;
      },

      update: (values: any) => {
        return {
          eq: (col: string, val: any) => {
            let chainable: any;
            const promise = (async () => {
              try {
                if (table === 'cart_items') {
                   const data = await apiFetch('/cart/update', { method: 'PUT', body: JSON.stringify({ productId: parseInt(val), quantity: values.quantity }) });
                   return { data, error: null };
                }
                const data = await apiFetch(`${path}/${val}`, { method: 'PUT', body: JSON.stringify(values) });
                return { data, error: null };
              } catch (error) {
                return { data: null, error };
              }
            })();
            
            chainable = promise;
            chainable.select = () => chainable;
            chainable.single = () => chainable;
            return chainable;
          },
          in: (col: string, vals: any[]) => {
            let chainable: any;
            const promise = (async () => {
              try {
                await Promise.all(vals.map(v => apiFetch(`${path}/${v}`, { method: 'PUT', body: JSON.stringify(values) })));
                return { data: null, error: null };
              } catch (error) {
                return { data: null, error };
              }
            })();
            
            chainable = promise;
            chainable.select = () => chainable;
            chainable.single = () => chainable;
            return chainable;
          }
        };
      },

      upsert: async (values: any) => {
        try {
          const data = await apiFetch(path, { method: 'POST', body: JSON.stringify(values) });
          return { data, error: null };
        } catch (error) {
          return { data: null, error };
        }
      },

      delete: () => ({
        eq: async (col: string, val: any) => {
          try {
            if (table === 'cart_items') {
               await apiFetch(`/cart/remove/${val}`, { method: 'DELETE' });
               return { error: null };
            }
            await apiFetch(`${path}/${val}`, { method: 'DELETE' });
            return { error: null };
          } catch (error) {
            return { error };
          }
        },
        in: async (col: string, vals: any[]) => {
          try {
            await Promise.all(vals.map(v => apiFetch(`${path}/${v}`, { method: 'DELETE' })));
            return { error: null };
          } catch (error) {
            return { error };
          }
        },
      }),
    };
  },
};
