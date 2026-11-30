# تسليم الأجزاء التانية (Supervised / Unsupervised / Search / CSP)

الـ Database والـ Backend والربط بالواجهة خلصوا. الأجزاء الأربعة دي **سايباها فاضية عن قصد** عشان ناس تانيه تكمل فيها، وكل جزء ليه ملف واحد جاهز مستنيه.

## الحالة

| الجزء | الملف اللي يتكتب فيه | الحالة | المسؤول |
|---|---|---|---|
| Database + Backend + CORS + Validation | `app/` (routes, repositories, db) | ✅ جاهز ومتجرب | — |
| Map & Routes (locations + routes) | `app/analysis/map_builder.py` | ✅ جاهز (من الداتا بيز) | — |
| Supervised Learning | `app/ai/supervised.py` | ⏳ متبقي | ……… |
| Unsupervised (K-Means) | `app/ai/clustering.py` | ⏳ متبقي | ……… |
| Search (BFS / UCS / A*) | `app/ai/search.py` | ⏳ متبقي | ……… |
| CSP & Smart Allocation | `app/ai/csp.py` | ⏳ متبقي | ……… |
| Traditional vs AI (اختياري، بيعتمد على CSP) | `app/ai/traditional_vs_ai.py` | ⏳ متبقي | ……… |

الملفات دي دلوقتي بترمي `NotImplementedError`. الـ API بيرجع القسم `null` و`meta.modules.<قسم>.status = "not_implemented"`، والواجهة بتعرض الرسالة دي جوه القسم نفسه. **مفيش أي أرقام تجريبية بتتعرض كنتيجة.**

## إزاي تضيف الكود بتاعك

1. افتح ملفك (مثلًا `app/ai/csp.py`). فوق الملف docstring فيه **الشكل بالظبط** اللي لازم ترجعه (ده اللي الـ Visualization بتقراه).
2. امسح سطر `raise NotImplementedError(...)` واكتب الخوارزمية جوه `run(context)`، وارجع `dict`. لو الداتا مش كفاية ارجع `None`.
3. لو محتاج مكتبة (`scikit-learn`, `numpy`, `pandas`...) ضيفها في `requirements.txt`.
4. شغّل السيرفر `python run.py`، وافتح الواجهة واضغط **Run AI Analysis**، أو جرّب من غير واجهة:
   ```bash
   curl -X POST http://localhost:8000/api/analysis/run -H "Content-Type: application/json" -d "{}"
   ```
   بعد `python seed.py` عندك داتا تجريبية للتشغيل. (داتا تطوير بس، مش نتايج.)
5. شوف `meta.modules.<قسمك>`: `ok` يعني اتعرض، `error` فيها رسالة الاستثناء، و`empty` يعني رجعت `None`.
6. ضيف تست في `tests/` وشغّل `python -m unittest discover -s tests -t .`

مفيش حاجة تانية تتغير: الـ routes والداتا بيز والواجهة بتلقط النتيجة تلقائيًا. لو موديول فشل، الباقي بيكمل عادي.

## اللي بيوصلك في `run(context)`

| الحقل | المحتوى |
|---|---|
| `context.providers` | قايمة dicts: `id, name, type, location, food, quantity (kg), expiry, latitude, longitude` |
| `context.recipients` | نفس الشكل، بس `neededBy` بدل `expiry` |
| `context.distributions` | التخصيصات الموجودة فعلًا (Pending + Completed) |
| `context.locations` | `{"p1": {...}, "r1": {...}}` للأماكن اللي ليها إحداثيات (provider = `p<id>`, recipient = `r<id>`) |
| `context.settings` | الوحدات (`kg/km/min`) و`avg_speed_kmh` |
| `context.results` | نتايج الموديولات اللي اشتغلت قبلك |

ترتيب التنفيذ في `app/ai/__init__.py` → `PIPELINE`: **supervised → clustering → search → csp → traditionalVsAI**. تقدر تقرا ناتج اللي قبلك، مثلًا الـ CSP يقرا `context.results["search"]`. وتقدر تغيّر الترتيب لو محتاجين.

أدوات جاهزة: `from app.geo import haversine_km` (مسافة بالكيلومتر بين نقطتين، تنفع كتكلفة أو كـ heuristic لـ A*).
الـ numpy arrays / `nan` / dates في النتيجة بتتحول تلقائيًا لـ JSON سليم.

## الشكل المطلوب لكل جزء (مأخوذ من الـ Visualization الفعلية)

- **Supervised**: `mode, modelName, algorithm, metrics{...}, actualVsPredicted[{id,actual,predicted}], confusionMatrix, predictions[{id,recipient,foodType,actual,predicted,confidence}]`
- **K-Means**: `clusters[{cluster_id, label, members_count, items[أسماء], centroid{x,y}}]`
- **Search**: `bfs / ucs / astar` كلهم بنفس الشكل `{path[], path_cost, explored_nodes, steps[{step,node,cost}]}`. الاسم **`path_cost`** (مش `total_cost`)
- **CSP**: `assignments[{id, provider_name, recipient_name, food, quantity, provider_id, recipient_id}]` و`constraints[{id,name,description,satisfied}]`. الـ `provider_id/recipient_id` بيرسموا الـ routes على الخريطة.

التفاصيل الكاملة والأمثلة في docstring كل ملف.

## قواعد لازم تتحقق (متفق عليها)

- مجموع المسحوب من أي Provider ≤ المخزون بتاعه.
- اللي بيتخصص لأي Recipient ≤ احتياجه.
- مفيش تخصيص يتحسب مرتين.
- أي قيد مش متحقق لازم يرجع سببه (`satisfied: false` + `description`).

الـ endpoint بتاع `/api/distributions` بيفرض أول 3 قواعد على أي تخصيص بيتأكد فعلًا (409 + السبب)، فالـ CSP لازم يلتزم بيهم برضه.

## ملاحظات على الواجهة (للمسؤول عن كل جزء)

1. **`SupervisedLearningVisualization.jsx`**: دالة `normalizeResults` بتملى أي حقل ناقص (metrics / predictions / actualVsPredicted) من `DEMO_DATA` الداخلية. يعني لو رجّعتوا نتيجة ناقصة هتظهر أرقام تجريبية على إنها حقيقية. ابعتوا كل الحقول، أو شيلوا الـ fallback ده.
2. **CSP**: الواجهة لسه مابتعرضش `failure_reasons` أو `is_valid`، لو عايزينهم يتعرضوا لازم يتضافوا في `CSPVisualization.jsx`.
3. **`src/data/mockAnalysisData.js`**: فيه `total_cost` في الـ Search، والواجهة بتقرا `path_cost`. الـ mock مش مطابق للـ contract.
4. **الـ demo mode**: لو `VITE_USE_MOCK_DATA=true` الواجهة بتعرض الـ mock ومابتكلمش الـ backend في التحليل. للتجربة الحقيقية خليه `false`.

## اللي ماتلمسش

أنا ماعدّلتش في الـ Visualizations بتاعة الأربع أجزاء دول ولا في خوارزمياتهم. التعديلات في الواجهة اتحصرت في الربط بالـ Backend: `App.jsx` و`services/api.js` و`pages/AIAnalysis.jsx`، وخانات الإحداثيات الاختيارية في `pages/Providers.jsx` و`pages/Recipients.jsx` (وملف `utils/coordinates.js`).
