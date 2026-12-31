# MEGA Test Drive: Сар шинийн тест драйв

Sain Motors-ын 2027.01.09-ний өдөрлөгийн бүртгэлийн хуудас. Бүртгэл Google Sheets рүү орно.

## Нээж үзэх

```
npm run dev
```

http://localhost:5180 дээр нээгдэнэ. Туршилтын бүртгэл жинхэнэ Sheet рүү орохгүй, http://localhost:5180/rows дээр харагдана.

## Google Sheets холбох

1. Sheet дээрээ **Extensions → Apps Script** нээнэ.
2. `apps-script/Code.gs`, `apps-script/appsscript.json` хоёрын кодыг хуулж хадгална.
3. **Deploy → New deployment → Web app**, Execute as: **Me**, Who has access: **Anyone**.
4. `/exec`-ээр төгссөн хаягийг `config.json`-ы `endpoint`-д бичнэ.

`Code.gs`-ийг өөрчилбөл **Manage deployments → Edit → New version** хийж байж хэрэгжинэ.

## Нийтлэх

Netlify репог холбоход `npm run build` ажиллаж, `dist/` нийтлэгдэнэ. `endpoint` хоосон бол build зориуд зогсоно.

Постын холбоосонд `?utm_source=facebook&utm_medium=reel` гэх мэт нэмбэл хаанаас орсон нь Sheet-д бичигдэнэ.

## Шалгах

```
npm test
```

## Цаг өөрчлөх

`index.html` доторх `when` мөр ба дөрвөн цагийн сонголтыг засна. Apps Script-ийг өөрчлөх шаардлагагүй.
